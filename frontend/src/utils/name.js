// Titles that should not be treated as someone's first name
const TITLES = /^(dr|prof|professor|mr|mrs|ms|miss|mx)\.?$/i;

// "Dr. Anita Sharma" -> { title: "Dr.", parts: ["Anita", "Sharma"] }
function splitName(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  const title = words.length > 1 && TITLES.test(words[0]) ? words[0] : null;
  return { title, parts: title ? words.slice(1) : words };
}

// How to greet someone: "Aarav" for "Aarav Patel", "Dr. Sharma" for "Dr. Anita Sharma"
export function greetingName(name, fallback = '') {
  const { title, parts } = splitName(name);
  if (parts.length === 0) return fallback;
  if (title) return `${title} ${parts[parts.length - 1]}`;
  return parts[0];
}

// Avatar initials, ignoring titles: "Dr. Anita Sharma" -> "AS", "Aarav Patel" -> "AP"
export function initialsOf(name) {
  const { parts } = splitName(name);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
