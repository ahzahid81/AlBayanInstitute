// Reads the 11-character video id out of any usual YouTube link:
// youtube.com/watch?v=ID, youtu.be/ID, youtube.com/embed/ID, /shorts/ID, /live/ID.
const ID = /^[A-Za-z0-9_-]{11}$/;

const youtubeId = (input = "") => {
  const text = String(input).trim();
  if (ID.test(text)) return text;
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return "";
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "").toLowerCase();
  let id = "";
  if (host === "youtu.be") id = url.pathname.split("/")[1] || "";
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") id = url.searchParams.get("v") || "";
    else {
      const [, kind, value] = url.pathname.split("/");
      if (["embed", "shorts", "live", "v"].includes(kind)) id = value || "";
    }
  }
  return ID.test(id) ? id : "";
};

module.exports = { youtubeId };
