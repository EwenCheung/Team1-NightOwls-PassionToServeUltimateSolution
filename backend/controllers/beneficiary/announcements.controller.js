import * as announcementsModel from "../../models/beneficiary/announcements.models.js"

export const getAllAnnouncements = async (req, res) => {
    try {
        const { page, numPerPage } = req.query
        const beneficiaryID = req.session?.user?.beneficiary_id
        const results = await announcementsModel.getAllAnnouncements(page, numPerPage, beneficiaryID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const getFollowingAnnouncements = async (req, res) => {
    try {
        const { page, numPerPage } = req.query
        const beneficiaryID = req.session?.user?.beneficiary_id
        const results = await announcementsModel.getFollowingAnnouncements(page, numPerPage, beneficiaryID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const getRegisteredAnnouncements = async (req, res) => {
    try {
        const { page, numPerPage } = req.query
        const beneficiaryID = req.session?.user?.beneficiary_id
        const results = await announcementsModel.getRegisteredAnnouncements(page, numPerPage, beneficiaryID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};
