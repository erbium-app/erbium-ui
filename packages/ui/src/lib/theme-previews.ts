/**
 * Preview images for the light, dark and system themes, embedded so example cards and app
 * pickers need no asset pipeline. Pair them with a Field and RadioGroup in a theme card toggle.
 */
const themePreviews = {
  light:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAACMBAMAAAAuIT67AAAAG1BMVEXk5Of////a2tro6Ov9/f37+/v4+Pnj4+P19fcEAL0CAAABEklEQVRo3u3WsQqDMBgEYNHFNVAlowSKawoOXYvgnr6B0CfwDfrm7ZhShYB3kpa74R+/IeE//kJRFEVRFIWTazCgfLq1MRw4kODakOALC36y4MCCDRtuli7EEwbfnTvHEwaXzvXxhMHunXjmDy/OdfHM//Oasg/xzH9BBAs+EC4AESxYsGDBOLh6kIp+MCR4ZsGGBd9+7ilon1fNuisEC97Xx9avWoCVHlctQAm1qxagj0+rFqKPWU9hM/q8pD6efEYLIlhwbn28Uc7oE2vcV0LbaXf0cVo5w+9j1lNY+ueB7+PJ/+nmCRac0sfWQ+AhbWUhR2ELgRP7FnMfs57C5v153308+bwXRLBgwYIFCz4efgGCzxjUI5quXgAAAABJRU5ErkJggg==",
  dark: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAACMBAMAAAAuIT67AAAAG1BMVEUnJyo/P0ZSUlsqKi44OD4+PkRNTVVBQUk1NTpBEJA2AAABDElEQVRo3u3WMQ7CMAwF0EpZWC0VsWcoaxmQWDNwgKo9QW8AN+DmMEYlUaXavzLo/yHjG5L4yw3DMAzDMAwmt0GMsnBFIHBIIPggIPiCgl8oOKFgQcOnuXvkpxn8jPGcn2bwHGOXn2Zw/CQ//cPLq/D/eMvv5n9ACBPeEW4MQpgwYcKE7eBwBxX9VUBwQsGCgoefuwrY44XEvYIwYV0ft30Z04/0WMb0JdSWMX0fHyuavo8dXYXm8fR9PPWOBoQwYW99XCln6xVr1JVQPa2yj9fL2Xw/hl0F/PGM9+Op/9PJI0y40sfrfWuyYo0mcCqXjB7esgxv7mPfVwF7vJC++9b3gBAmTJgwYcL7w2/c9Rs4vuRJoAAAAABJRU5ErkJggg==",
  system:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALAAAACMBAMAAAAuIT67AAAALVBMVEUnJyrk5Oc/P0b////Z2dn6+vrb29vn5+r9/f339/fj4+M+PkQ4OD4qKi7z8/VFpboOAAABLElEQVRo3u3WsQ3CQAwF0KyAFCldCtpcd8oAkSwK2pOYABpaGioaRkjDAIgpkh1uBxahPQqDItvRQb4Ll6+w5S8XqwlVTCjAgAEDBgwY8NLhS/Afaj2h3uHaexs4GMG1N4JPVvDTCg5WsLeG20cX0q4G74gOaVeDS6Jt2tVgItqkXQ3eE1Ha1eA7UZf2/JfXlseQ9vwPBDDgGWGNhwUwYMCAAevB1c0o6M/eCO6tYG8FX39uFGbLq3r8FYABy/LYRQYWn/TIwOIQcgwszuOGgeV5nNEoJMuT5/EQMzoQwIBzy2MmnLVfrFEWQnw5pTzmw1n9PzYbhfnylP/jIf7p5QEG/D2P+WdY/mKNMpgPISeD+TxuhDCfx3mPQn15fB4PMe8DAQwYMGDAgOeHXzSNv/x/QmV9AAAAAElFTkSuQmCC",
} as const;

type ThemePreviewKey = keyof typeof themePreviews;

export { themePreviews };

export type { ThemePreviewKey };
