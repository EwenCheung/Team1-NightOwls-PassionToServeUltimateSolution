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

export const getUnreadCount = async (req, res) => {
    try {
        const beneficiaryID = req.session?.user?.beneficiary_id
        const count = await announcementsModel.getUnreadCount(beneficiaryID);
        return res.status(200).json({ count });
    } catch (e) {
        return res.status(e.status || 500).json({ error: e.message });
    }
};

export const markRead = async (req, res) => {
    try {
        const beneficiaryID = req.session?.user?.beneficiary_id
        const { announcementIds } = req.body ?? {};
        const result = await announcementsModel.markRead(beneficiaryID, announcementIds);
        return res.status(200).json({ ok: true, ...result });
    } catch (e) {
        return res.status(e.status || 500).json({ error: e.message });
    }
};
