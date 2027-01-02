const Holiday = require("../models/Holiday");

const appliesTo = (h, batchId) => !h.batches?.length || h.batches.some((b) => String(b._id || b) === String(batchId));

// Holidays of one day ("YYYY-MM-DD"), as a lookup: (batchId) => holiday or null.
const holidayLookup = async (day) => {
  const list = await Holiday.find({ from: { $lte: day }, to: { $gte: day } }).lean();
  return (batchId) => list.find((h) => appliesTo(h, batchId)) || null;
};

// Holidays not over by `day` that touch any of these batches, soonest first.
// Batch ids are left out, so a student never sees other batches.
const holidaysFor = async (batchIds, day) => {
  const list = await Holiday.find({ to: { $gte: day } }).sort({ from: 1 }).lean();
  return list
    .map((h) => ({ ...h, mine: batchIds.filter((id) => appliesTo(h, id)).map(String) }))
    .filter((h) => !h.batches?.length || h.mine.length)
    .map((h) => ({ _id: h._id, title: h.title, from: h.from, to: h.to, note: h.note, batches: h.batches?.length ? h.mine : [], updatedAt: h.updatedAt }));
};

module.exports = { holidayLookup, holidaysFor };
