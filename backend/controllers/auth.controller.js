import * as authModel from "../models/auth.model.js";
import * as beneficiaryModel from "../models/beneficiary.model.js";
import * as operatorModel from "../models/operator.model.js";
const { MICROSOFT_TENANT_ID = "common", BASE_URL } = process.env;

export const beneficiarylogin = (req, res) => {
  const url = authModel.buildAuthUrl(req);
  req.session.login_audience = "beneficiary";
  req.session.save(() => {
    res.redirect(url);
  });
};

export const operatorlogin = (req, res) => {
  const url = authModel.buildAuthUrl(req);
  req.session.login_audience = "operator";
  req.session.save(() => {
    res.redirect(url);
  });
};

export const callback = async (req, res) => {
  try {
    const { code, state, error, error_description } = req.query;
    if (error)
      return res
        .status(400)
        .send(`Login error: ${error} ${error_description || ""}`);
    if (!code || !state || state !== req.session.oauth_state)
      return res.status(400).send("Invalid state");
    delete req.session.oauth_state;

    const audience = req.session.login_audience || "beneficiary";
    delete req.session.login_audience;

    const tokens = await authModel.exchangeCodeForTokens(code);
    const me = await authModel.fetchGraphMe(tokens.access_token);
    const email = me.mail || me.userPrincipalName;
    const name =
      me.displayName ||
      [me.givenName, me.surname].filter(Boolean).join(" ") ||
      email;
    if (!email)
      return res
        .status(400)
        .send("Your Microsoft account has no email address.");

    let sessionUser,
      isNew = false;

    if (audience === "operator") {
      const operator = await authModel.upsertOperatorFromMicrosoft({ email, name });
      sessionUser = {
        type: "operator",
        operator_id: operator.operator_id,
        email: operator.email,
        name: operator.name,
      };
      isNew = !!operator.is_new;
    } else {
      const beneficiary = await beneficiaryModel.upsertBeneficiaryFromMicrosoft({
        email,
        name,
        picture: null,
        telegram: null,
      });
      sessionUser = {
        type: "beneficiary",
        beneficiary_id: beneficiary.beneficiary_id,
        email: beneficiary.email,
        name: beneficiary.name,
      };
      isNew = !!beneficiary.is_new;
    }

    req.session.tokens = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      id_token: tokens.id_token,
      expires_at: Date.now() + (tokens.expires_in - 60) * 1000,
    };
    req.session.user = sessionUser;

    if (audience === "operator") {
      var base = `${BASE_URL}/operator`;
    } else if (isNew) {
      var base = `${BASE_URL}/home?isNew=True`;
    } else {
      var base = `${BASE_URL}/home`;
    }

    return res.redirect(base);
  } catch (e) {
    console.log(e);
    return res.status(500).send("Auth callback failed");
  }
};

export const session = (req, res) => {
  if (!req.session.tokens?.access_token) {
    return res.status(200).json({ authenticated: false });
  }
  res.status(200).json({ authenticated: true });
};

export const me = async (req, res) => {
  try {
    const sessionUser = req.session?.user;
    if (!sessionUser) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    if (sessionUser.type === "beneficiary") {
      const beneficiary = await beneficiaryModel.getBeneficiaryById(sessionUser.beneficiary_id);
      if (!beneficiary) {
        return res.status(401).json({ error: "User not found" });
      }
      return res.json({
        type: "beneficiary",
        beneficiary_id: beneficiary.beneficiary_id,
        name: beneficiary.name,
        email: beneficiary.email,
        telegram: beneficiary.telegram,
        picture: beneficiary.picture,
      });
    }

    if (sessionUser.type === "operator") {
      const operator = await operatorModel.getOperatorById(sessionUser.operator_id);
      if (!operator) {
        return res.status(401).json({ error: "User not found" });
      }
      return res.json({
        type: "operator",
        operator_id: operator.operator_id,
        name: operator.name,
        email: operator.email,
        picture: operator.picture,
      });
    }

    return res.status(400).json({ error: "Unknown user type" });
  } catch (e) {
    return res.status(500).json({ error: "Failed to fetch user data" });
  }
};

export const logout = (req, res) => {
  req.session.destroy(() => {
    const logoutUrl = new URL(
      `https://login.microsoftonline.com/${MICROSOFT_TENANT_ID}/oauth2/v2.0/logout`
    );
    logoutUrl.searchParams.set("post_logout_redirect_uri", `${BASE_URL}/`);
    res.redirect(logoutUrl.toString());
  });
};
