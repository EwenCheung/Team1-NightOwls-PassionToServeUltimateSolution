import * as attendanceModel from "../../models/operator/attendance.model.js";

export const getRegistrationsByEvent = async (req, res) => {
    try {
        const { eventID } = req.query
        const operatorID = req.session?.user?.operator_id
        const results = await attendanceModel.getRegistrationsByEvent(eventID, operatorID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const markPresent = async (req, res) => {
    try {
        const { beneficiaryID, eventID } = req.body
        const operatorID = req.session?.user?.operator_id
        const results = await attendanceModel.markPresent(beneficiaryID, eventID, operatorID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const markAbsent = async (req, res) => {
    try {
        const { beneficiaryID, eventID } = req.body
        const operatorID = req.session?.user?.operator_id
        const results = await attendanceModel.markAbsent(beneficiaryID, eventID, operatorID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const unregisterBeneficiary = async (req, res) => {
    try {
        const { beneficiaryID, eventID } = req.query
        const operatorID = req.session?.user?.operator_id
        const results = await attendanceModel.unregisterBeneficiary(beneficiaryID, eventID, operatorID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};

export const getRegistrationsByEventByBeneficiary = async (req, res) => {
    try {
        const { eventID, beneficiaryID } = req.query
        const operatorID = req.session?.user?.operator_id
        const results = await attendanceModel.getRegistrationsByEventByBeneficiary(eventID, operatorID, beneficiaryID);
        return res.status(200).json(results);
    } catch (e) {
        if (e.status) {
            return res.status(e.status).json({ error: e.message });
        }else{
            return res.status(500).json({error: e.message});
        }
    }
};
