// Sample products used only on first run. They are marked sample:true and show a
// "Sample" badge on the site. Edit or delete them from the Admin Panel.
const now = new Date().toISOString();
const D = {
  "excellent": {
    "topCover": "Original factory finish",
    "cPanel": "Original factory finish",
    "backCover": "Original factory finish",
    "ramSsd": "Original pulled RAM and SSD"
  },
  "very_good": {
    "topCover": "Premium refinished top cover",
    "cPanel": "Original factory finish",
    "backCover": "Original factory finish",
    "ramSsd": "Original pulled RAM and SSD"
  },
  "good": {
    "topCover": "Repainted",
    "cPanel": "Repainted",
    "backCover": "Repainted",
    "ramSsd": "Chinese replacement RAM and SSD"
  }
};
const std = () => ({
  excellent: { enabled: true, price: 0, stock: 0, moq: 5, ...D.excellent },
  very_good: { enabled: true, price: 0, stock: 0, moq: 5, ...D.very_good },
  good: { enabled: true, price: 0, stock: 0, moq: 5, ...D.good },
});
const p = (id, brand, series, model, processor, ram, ssd, screen) => ({
  id, slug: `${brand} ${model}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'), brand, series, model, processor, ram, ssd, screen,
  keyboard: 'US English', notes: '', images: [], videos: [], grades: std(),
  featured: true, active: true, sample: true, createdAt: now, updatedAt: now,
});
module.exports = [
  p('s00000000001', 'HP', 'HP EliteBook', 'EliteBook 840 G8', 'Intel Core i5 11th Gen', '16GB', '256GB NVMe', '14" FHD'),
  p('s00000000002', 'Dell', 'Dell Latitude', 'Latitude 5420', 'Intel Core i7 11th Gen', '16GB', '256GB NVMe', '14" FHD'),
  p('s00000000003', 'Lenovo', 'Lenovo ThinkPad', 'ThinkPad T14 Gen 2', 'Intel Core i5 11th Gen', '16GB', '512GB NVMe', '14" FHD'),
];
