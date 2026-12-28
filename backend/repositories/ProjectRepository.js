
import BaseRepository from "./BaseRepository.js";
import ProjectMapper from "../mappers/ProjectMapper.js";
class ProjectRepository extends BaseRepository {

    findAll() {
        return this.findMany(`
            SELECT *
            FROM projects
            ORDER BY name
        `);
    }

    findById(projectId) {
        return this.findOne(`
            SELECT *
            FROM projects
            WHERE project_id = ?
        `, [projectId]);
    }

    findByPerson(personId) {
        return this.findMany(`
            SELECT p.*, pm.role AS membership_role
            FROM projects p
            JOIN project_memberships pm
                ON p.project_id = pm.project_id
            WHERE pm.person_id = ?
              AND pm.is_active = 1
        `, [personId]);
    }

    findMembers(projectId) {
        return this.findMany(`
            SELECT
                p.person_id,
                p.name,
                pm.role,
                pm.joined_at
            FROM project_memberships pm
            JOIN persons p
                ON pm.person_id = p.person_id
            WHERE pm.project_id = ?
              AND pm.is_active = 1
        `, [projectId]);
    }

    create(project) {
        return this.execute(`
            INSERT INTO projects (
                project_id, name, description, status
            )
            VALUES (?, ?, ?, ?)
        `, [
            project.projectId,
            project.name,
            project.description ?? null,
            project.status ?? "active"
        ]);
    }

    addMember(membership) {
        return this.execute(`
            INSERT INTO project_memberships (
                membership_id,
                person_id,
                project_id,
                role
            )
            VALUES (?, ?, ?, ?)
        `, [
            membership.membershipId,
            membership.personId,
            membership.projectId,
            membership.role
        ]);
    }

findProjectModel(projectId) {

    return ProjectMapper.toProject(
        this.findById(projectId)
    );
}

findAllProjectModels() {

    return this.findAll()
        .map(ProjectMapper.toProject);
}

findMembershipModels(personId) {

    const rows = this.findMany(
        `SELECT * FROM project_memberships
         WHERE person_id = ?`,
        [personId]
    );

    return rows.map(ProjectMapper.toMembership);
}

createProjectModel(project) {

    return this.create(project.toJSON());
}

addMembershipModel(membership) {

    return this.addMember(membership.toJSON());
}

}

export default ProjectRepository;
