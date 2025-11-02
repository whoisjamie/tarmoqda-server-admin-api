export const cookieConfig = {
  access: {
    httpOnly: true,
    secure: true,
    sameSite: "strict", // better for security (no CSRF)
    path: "/", // available site-wide
    maxAge: 4 * 60 * 60 * 1000, // 4h
  },
  refresh: {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/", // i tried to use only valid on auth/* endpoint but after that we have reissue the access token problem
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7d
  },
  device: {
    httpOnly: false,
    secure: true,
    sameSite: "lax",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  },
};
