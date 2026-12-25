// Meta Pixel helper. fbq index.html se aata hai.
// Ad-blocker ki wajah se fbq na mile to bhi app nahi tutega.
const fire = (type, name, params) => {
  try { window.fbq?.(type, name, params); } catch { /* tracking kabhi app ko na roke */ }
};

export const track = (name, params = {}) => fire('track', name, params); // Meta standard events
export const trackCustom = (name, params = {}) => fire('trackCustom', name, params); // custom events
