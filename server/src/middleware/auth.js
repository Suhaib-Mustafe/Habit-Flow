export function demoAuth(userId) {
  return (req, _res, next) => {
    req.userId = userId;
    next();
  };
}
