export function requireAuth(role) {
  return function (req, res, next) {
    // Check if user is logged in
    if (!req.session?.user?.type) {
      return res.status(401).json({ error: "Unauthorised" });
    }

    // If a role is specified, enforce it
    if (role && req.session.user.type !== role) {
      return res.status(403).json({ error: `${role}s only` });
    }

    // If all okay, then continue YIPEEEEEEEEEEEEE
    next();
  };
}
