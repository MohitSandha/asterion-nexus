
import BaseMapper from "./BaseMapper.js";

import SpecialistProfile from
    "../models/specialists/SpecialistProfile.js";

import Certification from
    "../models/specialists/Certification.js";

import SpecialistReservation from
    "../models/specialists/SpecialistReservation.js";

import ClientAcceptance from
    "../models/specialists/ClientAcceptance.js";

class SpecialistMapper {

    static toProfile(row) {

        return BaseMapper.toDomain(
            row,
            SpecialistProfile,
            {
                booleans: ["isActive"],
                requiredFields: [
                    "specialistId",
                    "personId",
                    "expertise",
                    "isActive"
                ]
            }
        );
    }

    static toCertification(row) {

        return BaseMapper.toDomain(
            row,
            Certification,
            {
                requiredFields: [
                    "certificationId",
                    "specialistId",
                    "name",
                    "issuedDate",
                    "expiryDate"
                ]
            }
        );
    }

    static toReservation(row) {

        return BaseMapper.toDomain(
            row,
            SpecialistReservation,
            {
                booleans: ["requiresAcceptance"],
                requiredFields: [
                    "reservationId",
                    "specialistId",
                    "projectId",
                    "requestedBy",
                    "startTime",
                    "endTime",
                    "status",
                    "requiresAcceptance",
                    "revisionNumber",
                    "createdAt"
                ]
            }
        );
    }

    static toAcceptance(row) {

        return BaseMapper.toDomain(
            row,
            ClientAcceptance,
            {
                requiredFields: [
                    "acceptanceId",
                    "reservationId",
                    "specialistId",
                    "reservationRevision",
                    "clientId",
                    "decision",
                    "decisionDate"
                ]
            }
        );
    }

    static toPersistence(model) {

        return BaseMapper.toPersistence(
            model.toJSON()
        );
    }
}

export default SpecialistMapper;
