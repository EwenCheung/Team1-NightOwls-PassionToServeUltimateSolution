import * as certificatesModel from "../../models/volunteer/certificates.model.js";

export const getCertificates = async (req, res) => {
  try {
    const volunteer_id = req.session?.user?.volunteer_id;
    const [certs, summary] = await Promise.all([
      certificatesModel.getCertificates(volunteer_id),
      certificatesModel.getHoursSummary(volunteer_id),
    ]);
    return res.status(200).json({ certificates: certs, summary });
  } catch (e) {
    return res.status(e.status ?? 500).json({ error: e.message });
  }
};
