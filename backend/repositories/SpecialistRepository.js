
import BaseRepository from "./BaseRepository.js";
import SpecialistMapper from "../mappers/SpecialistMapper.js";


class SpecialistRepository extends BaseRepository {

    findAll() {
        return this.findMany(`
            SELECT sp.*, p.name
            FROM specialist_profiles sp
            JOIN persons p
                ON sp.person_id = p.person_id
            WHERE sp.is_active = 1
        `);
    }

    findById(specialistId) {
        return this.findOne(`
            SELECT sp.*, p.name
            FROM specialist_profiles sp
            JOIN persons p
                ON sp.person_id = p.person_id
            WHERE sp.specialist_id = ?
        `, [specialistId]);
    }

    findByExpertise(expertise) {
        return this.findMany(`
            SELECT sp.*, p.name
            FROM specialist_profiles sp
            JOIN persons p
                ON sp.person_id = p.person_id
            WHERE sp.expertise LIKE ?
              AND sp.is_active = 1
        `, [`%${expertise}%`]);
    }

    findCertifications(specialistId) {
        return this.findMany(`
            SELECT *
            FROM certifications
            WHERE specialist_id = ?
        `, [specialistId]);
    }

    findReservations(specialistId) {
        return this.findMany(`
            SELECT *
            FROM specialist_reservations
            WHERE specialist_id = ?
            ORDER BY start_time
        `, [specialistId]);
    }

    findProjectReservations(projectId) {
        return this.findMany(`
            SELECT sr.*, p.name AS specialist_name
            FROM specialist_reservations sr
            JOIN specialist_profiles sp
                ON sr.specialist_id = sp.specialist_id
            JOIN persons p
                ON sp.person_id = p.person_id
            WHERE sr.project_id = ?
            ORDER BY sr.start_time
        `, [projectId]);
    }

    findReservationById(reservationId) {
        return this.findOne(`
            SELECT *
            FROM specialist_reservations
            WHERE reservation_id = ?
        `, [reservationId]);
    }

    findOverlappingReservations(
        specialistId,
        startTime,
        endTime,
        excludedReservationId = null
    ) {
        return this.findMany(`
            SELECT *
            FROM specialist_reservations
            WHERE specialist_id = ?
              AND status = 'confirmed'
              AND start_time < ?
              AND end_time > ?
              AND (? IS NULL OR reservation_id != ?)
        `, [
            specialistId,
            endTime,
            startTime,
            excludedReservationId,
            excludedReservationId
        ]);
    }

    createReservation(reservation) {
        return this.execute(`
            INSERT INTO specialist_reservations (
                reservation_id,
                specialist_id,
                project_id,
                requested_by,
                start_time,
                end_time,
                requires_acceptance
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            reservation.reservationId,
            reservation.specialistId,
            reservation.projectId,
            reservation.requestedBy,
            reservation.startTime,
            reservation.endTime,
            reservation.requiresAcceptance ? 1 : 0
        ]);
    }

    findAcceptances(reservationId) {
        return this.findMany(`
            SELECT *
            FROM client_acceptances
            WHERE reservation_id = ?
            ORDER BY decision_date DESC, rowid DESC
        `, [reservationId]);
    }

    addAcceptance(acceptance) {
        return this.execute(`
            INSERT INTO client_acceptances (
                acceptance_id,
                reservation_id,
                specialist_id,
                reservation_revision,
                client_id,
                decision,
                comments
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            acceptance.acceptanceId,
            acceptance.reservationId,
            acceptance.specialistId,
            acceptance.reservationRevision,
            acceptance.clientId,
            acceptance.decision,
            acceptance.comments ?? null
        ]);
    }

    tryConfirm(reservationId, expectedRevision) {
        return this.transaction(() => {

            const reservation =
                this.findReservationById(reservationId);

            if (!reservation) {
                throw new Error("Reservation not found");
            }

            if (
                reservation.status !== "pending" ||
                reservation.revision_number !== expectedRevision
            ) {
                throw new Error(
                    "Reservation state has changed"
                );
            }

            const conflicts =
                this.findOverlappingReservations(
                    reservation.specialist_id,
                    reservation.start_time,
                    reservation.end_time,
                    reservationId
                );

            if (conflicts.length > 0) {
                return false;
            }

            const result = this.execute(`
                UPDATE specialist_reservations
                SET status = 'confirmed'
                WHERE reservation_id = ?
                  AND status = 'pending'
                  AND revision_number = ?
            `, [reservationId, expectedRevision]);

            return result.changes === 1;
        });
    }

    cancelReservation(reservationId) {
        return this.execute(`
            UPDATE specialist_reservations
            SET status = 'cancelled'
            WHERE reservation_id = ?
              AND status IN ('pending', 'confirmed')
        `, [reservationId]);
    }

findProfileModel(specialistId) {

    return SpecialistMapper.toProfile(
        this.findById(specialistId)
    );
}

findProfileModels() {

    return this.findAll()
        .map(SpecialistMapper.toProfile);
}

findCertificationModels(specialistId) {

    return this.findCertifications(specialistId)
        .map(SpecialistMapper.toCertification);
}

findReservationModel(reservationId) {

    return SpecialistMapper.toReservation(
        this.findReservationById(reservationId)
    );
}

findReservationModels(specialistId) {

    return this.findReservations(specialistId)
        .map(SpecialistMapper.toReservation);
}

findProjectReservationModels(projectId) {

    return this.findProjectReservations(projectId)
        .map(SpecialistMapper.toReservation);
}

findAcceptanceModels(reservationId) {

    return this.findAcceptances(reservationId)
        .map(SpecialistMapper.toAcceptance);
}

createReservationModel(reservation) {

    if (
        reservation.status !== "pending" ||
        reservation.revisionNumber !== 1
    ) {
        throw new Error(
            "New reservations must be pending at revision 1"
        );
    }

    return this.createReservation(
        reservation.toJSON()
    );
}

addAcceptanceModel(acceptance) {

    return this.addAcceptance(
        acceptance.toJSON()
    );
}
findReservationsByProject(projectId) {

    return this.findMany(`
        SELECT
            sr.*,
            p.name AS specialist_name
        FROM specialist_reservations sr
        JOIN specialist_profiles sp
            ON sp.specialist_id = sr.specialist_id
        JOIN persons p
            ON p.person_id = sp.person_id
        WHERE sr.project_id = ?
        ORDER BY sr.start_time DESC
    `, [projectId]);
}

}

export default SpecialistRepository;
