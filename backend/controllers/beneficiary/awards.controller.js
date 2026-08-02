import * as awardsModel from "../../models/beneficiary/awards.model.js";

// One round trip for the whole Achievements page, same shape as the volunteer
// certificates controller.
export const getAwards = async (req, res) => {
  try {
    const beneficiaryId = req.session?.user?.beneficiary_id;
    const [name, certificates, badges, tracks_progress] = await Promise.all([
      awardsModel.getBeneficiaryName(beneficiaryId),
      awardsModel.getCertificates(beneficiaryId),
      awardsModel.getLessonBadges(beneficiaryId),
      awardsModel.getTracksProgress(beneficiaryId),
    ]);
    return res.status(200).json({ name, certificates, badges, tracks_progress });
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};

export const getCertificate = async (req, res) => {
  try {
    const beneficiaryId = req.session?.user?.beneficiary_id;
    const certificateId = Number(req.params.certificateId);
    if (!Number.isInteger(certificateId)) {
      return res.status(400).json({ error: "Invalid certificate id" });
    }
    const certificate = await awardsModel.getCertificateById(beneficiaryId, certificateId);
    if (!certificate) return res.status(404).json({ error: "No such certificate" });
    return res.status(200).json(certificate);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e.message });
  }
};
