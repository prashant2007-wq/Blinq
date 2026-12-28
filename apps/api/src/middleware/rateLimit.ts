import rateLimit from "express-rate-limit";

/** General API rate limiter: 120 requests per minute per IP. */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many requests, please try again shortly",
    code: "RATE_LIMITED",
  },
});

/** Stricter rate limiter for auth and onboarding endpoints: 25 requests per minute. */
export const authRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 25,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many authentication attempts, please wait a moment",
    code: "AUTH_RATE_LIMITED",
  },
});
