export const colors = {
  accent: "#1F4FBF",
  accentDark: "#173C92",
  ink: "#15202B",
  muted: "#5B6878",
  line: "#DDE3EA",
  page: "#F2F4F7",
  card: "#FFFFFF",
  success: "#0B5137",
  successBg: "#E4F4EC",
  danger: "#8C1D18",
  dangerBg: "#FDECEA",
  warnBg: "#FFF4D6",
};

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
