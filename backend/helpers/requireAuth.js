const DEV_USERS = {
  operator:    { type: "operator",    operator_id: 0,    email: "dev@example.com",   name: "Dev Operator" },
  beneficiary: { type: "beneficiary", beneficiary_id: 0, phone: "+6500000000",        name: "Dev Beneficiary" },
  volunteer:   { type: "volunteer",   volunteer_id: 0,   phone: "+6500000001",        name: "Dev Volunteer" },
};

export function requireAuth(role) {
  return function (req, res, next) {
    if (process.env.AUTH_DISABLED === "true") {
      req.session.user = DEV_USERS[role] ?? DEV_USERS.beneficiary;
      return next();
    }

    if (!req.session?.user?.type) {
      return res.status(401).json({ error: "Unauthorised" });
    }

    if (role && req.session.user.type !== role) {
      return res.status(403).json({ error: `${role}s only` });
    }

    next();
  };
}
