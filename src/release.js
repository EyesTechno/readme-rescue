// The version that new workflows use. It is a commit, so it cannot change under anyone.
export const ACTION = "EyesTechno/readme-rescue@8b02a716d6b1d3260678ca16c0c491c7307978aa # v0.2.0";

// The page only offers the cards that this version can draw. The rest wait for the next one.
const order = (version) => version.split(".").reduce((sum, part) => sum * 1000 + Number(part), 0);
export const isReleased = ({ since = "0.0.0" }, version = ACTION.split("# v")[1]) => order(since) <= order(version);
