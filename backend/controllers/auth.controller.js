import * as authModel from "../models/auth.model.js";
import * as beneficiaryModel from "../models/beneficiary.model.js";
import * as operatorModel from "../models/operator.model.js";
import * as volunteerModel from "../models/volunteer.model.js";

export const verify = async (req, res) => {
  try {
    const { supabaseToken, role } = req.body;

    if (!supabaseToken || !role) {
      return res.status(400).json({ error: "supabaseToken and role are required" });
    }
    if (!["beneficiary", "operator", "volunteer"].includes(role)) {
      return res.status(400).json({ error: "role must be beneficiary, operator, or volunteer" });
    }

    const supabaseUser = await authModel.verifySupabaseToken(supabaseToken);

    let sessionUser;
    let isNew = false;

    if (role === "operator") {
      const email = supabaseUser.email;
      if (!email) {
        return res.status(400).json({ error: "Operator account has no email address" });
      }
      const name =
        supabaseUser.user_metadata?.full_name ||
        supabaseUser.user_metadata?.name ||
        email;
      const operator = await authModel.upsertOrGetOperator({ email, name });
      isNew = !!operator.is_new;
      sessionUser = {
        type: "operator",
        operator_id: operator.operator_id,
        email: operator.email,
        name: operator.name,
      };
    } else if (role === "beneficiary") {
      const email = supabaseUser.email;
      if (!email) {
        return res.status(400).json({ error: "Beneficiary account has no email address" });
      }
      const name =
        supabaseUser.user_metadata?.full_name ||
        supabaseUser.user_metadata?.name ||
        email;
      const beneficiary = await beneficiaryModel.upsertOrGetBeneficiary({ email, name });
      isNew = !!beneficiary.is_new;
      sessionUser = {
        type: "beneficiary",
        beneficiary_id: beneficiary.beneficiary_id,
        email: beneficiary.email,
        name: beneficiary.name,
      };
    } else {
      const email = supabaseUser.email;
      if (!email) {
        return res.status(400).json({ error: "Volunteer account has no email address" });
      }
      const name =
        supabaseUser.user_metadata?.full_name ||
        supabaseUser.user_metadata?.name ||
        email;
      const volunteer = await authModel.upsertOrGetVolunteer({ email, name });
      isNew = !!volunteer.is_new;
      sessionUser = {
        type: "volunteer",
        volunteer_id: volunteer.volunteer_id,
        email: volunteer.email,
        name: volunteer.name,
      };
    }

    req.session.user = sessionUser;
    await new Promise((resolve, reject) =>
      req.session.save((err) => (err ? reject(err) : resolve()))
    );

    return res.json({ ok: true, type: sessionUser.type, isNew });
  } catch (e) {
    console.error("Auth verify error:", e);
    return res.status(401).json({ error: e.message || "Authentication failed" });
  }
};

export const me = async (req, res) => {
  try {
    const sessionUser = req.session?.user;
    if (!sessionUser) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    if (sessionUser.type === "beneficiary") {
      const beneficiary = await beneficiaryModel.getBeneficiaryById(
        sessionUser.beneficiary_id
      );
      if (!beneficiary) {
        return res.status(401).json({ error: "User not found" });
      }
      return res.json({
        type: "beneficiary",
        beneficiary_id: beneficiary.beneficiary_id,
        name: beneficiary.name,
        phone: beneficiary.phone,
        email: beneficiary.email,
        telegram: beneficiary.telegram,
        picture: beneficiary.picture,
        interests: beneficiary.interests,
        activity_tags: beneficiary.activity_tags,
        learning_goal: beneficiary.learning_goal,
        starting_knowledge: beneficiary.starting_knowledge,
        profile_completed: beneficiary.profile_completed,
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

    if (sessionUser.type === "volunteer") {
      const volunteer = await volunteerModel.getVolunteerById(sessionUser.volunteer_id);
      if (!volunteer) {
        return res.status(401).json({ error: "User not found" });
      }
      return res.json({
        type: "volunteer",
        volunteer_id: volunteer.volunteer_id,
        name: volunteer.name,
        phone: volunteer.phone,
        email: volunteer.email,
        picture: volunteer.picture,
        skills: volunteer.skills,
        languages: volunteer.languages,
        availability: volunteer.availability,
      });
    }

    return res.status(400).json({ error: "Unknown user type" });
  } catch (e) {
    console.error("Auth me error:", e);
    return res.status(500).json({ error: "Failed to fetch user data" });
  }
};

export const logout = (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
};
