const Holiday = require("../models/Holiday");
const { fail, wrap, pick } = require("../utils/http");

const clean = (body) => {
  const data = pick(body, ["title", "from", "to", "batches", "note"]);
  if (data.from && !data.to) data.to = data.from;
  return data;
};
const wrongOrder = (d) => d.from && d.to && d.to < d.from;

// GET /holidays?from=YYYY-MM-DD : holidays not over by that day (all when left out).
const getHolidays = wrap(async (req, res) => {
  const filter = req.query.from ? { to: { $gte: String(req.query.from) } } : {};
  res.json(await Holiday.find(filter).populate("batches", "name code").sort({ from: 1 }).lean());
});

const createHoliday = wrap(async (req, res) => {
  const data = clean(req.body);
  if (wrongOrder(data)) return fail(res, 400, "The last day cannot be before the first day.");
  const holiday = await Holiday.create(data);
  res.status(201).json({ success: true, message: "Holiday added.", holiday });
});

const updateHoliday = wrap(async (req, res) => {
  const holiday = await Holiday.findById(req.params.id);
  if (!holiday) return fail(res, 404, "Holiday not found.");
  holiday.set(clean(req.body));
  if (wrongOrder(holiday)) return fail(res, 400, "The last day cannot be before the first day.");
  await holiday.save();
  res.json({ success: true, message: "Holiday updated.", holiday });
});

const deleteHoliday = wrap(async (req, res) => {
  const holiday = await Holiday.findByIdAndDelete(req.params.id);
  if (!holiday) return fail(res, 404, "Holiday not found.");
  res.json({ success: true, message: "Holiday deleted." });
});

module.exports = { getHolidays, createHoliday, updateHoliday, deleteHoliday };
