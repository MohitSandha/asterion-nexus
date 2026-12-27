
-- ==========================================
-- 1. IDENTITY AND PROJECT MANAGEMENT
-- ==========================================

CREATE TABLE IF NOT EXISTS persons (
    person_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    )
);

CREATE TABLE IF NOT EXISTS user_accounts (
    account_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS projects (
    project_id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN (
            'active', 'completed', 'archived'
        )),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    )
);

CREATE TABLE IF NOT EXISTS project_memberships (
    membership_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    role TEXT NOT NULL,
    joined_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    UNIQUE (person_id, project_id)
);


-- ==========================================
-- 2. KNOWLEDGE MANAGEMENT
-- ==========================================

CREATE TABLE IF NOT EXISTS knowledge_resources (
    resource_id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    owner_id TEXT NOT NULL,
    classification TEXT NOT NULL DEFAULT 'internal'
        CHECK (classification IN (
            'public', 'internal', 'confidential'
        )),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (owner_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS document_versions (
    version_id TEXT PRIMARY KEY NOT NULL,
    resource_id TEXT NOT NULL,
    version_number INTEGER NOT NULL
        CHECK (version_number > 0),
    content TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft', 'under_review', 'approved',
            'rejected', 'published'
        )),
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),
    published_at TEXT,

    FOREIGN KEY (resource_id)
        REFERENCES knowledge_resources(resource_id),

    FOREIGN KEY (created_by)
        REFERENCES persons(person_id),

    UNIQUE (resource_id, version_number)
);

CREATE TABLE IF NOT EXISTS review_decisions (
    review_id TEXT PRIMARY KEY NOT NULL,
    version_id TEXT NOT NULL,
    reviewer_id TEXT NOT NULL,
    decision TEXT NOT NULL
        CHECK (decision IN ('approved', 'rejected')),
    comments TEXT,
    review_date TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (version_id)
        REFERENCES document_versions(version_id),

    FOREIGN KEY (reviewer_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS project_resources (
    project_id TEXT NOT NULL,
    resource_id TEXT NOT NULL,
    linked_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    PRIMARY KEY (project_id, resource_id),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    FOREIGN KEY (resource_id)
        REFERENCES knowledge_resources(resource_id)
);

CREATE TABLE IF NOT EXISTS resource_restrictions (
    restriction_id TEXT PRIMARY KEY NOT NULL,
    resource_id TEXT NOT NULL,
    restriction_type TEXT NOT NULL,
    reason TEXT NOT NULL,
    imposed_by TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (resource_id)
        REFERENCES knowledge_resources(resource_id),

    FOREIGN KEY (imposed_by)
        REFERENCES persons(person_id)
);

-- ==========================================
-- 3. PROJECT COLLABORATION
-- ==========================================

CREATE TABLE IF NOT EXISTS project_decisions (
    decision_id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL,
    description TEXT NOT NULL,
    recorded_by TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'approved', 'rejected'
        )),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    FOREIGN KEY (recorded_by)
        REFERENCES persons(person_id)
);

-- ==========================================
-- 4. SPECIALIST ALLOCATION
-- ==========================================

CREATE TABLE IF NOT EXISTS specialist_profiles (
    specialist_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT NOT NULL UNIQUE,
    expertise TEXT NOT NULL,
    experience_years INTEGER
        CHECK (experience_years >= 0),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS certifications (
    certification_id TEXT PRIMARY KEY NOT NULL,
    specialist_id TEXT NOT NULL,
    name TEXT NOT NULL,
    issued_date TEXT NOT NULL,
    expiry_date TEXT NOT NULL,
    issuing_body TEXT,

    CHECK (expiry_date > issued_date),

    FOREIGN KEY (specialist_id)
        REFERENCES specialist_profiles(specialist_id)
);

CREATE TABLE IF NOT EXISTS specialist_reservations (
    reservation_id TEXT PRIMARY KEY NOT NULL,
    specialist_id TEXT NOT NULL,
    project_id TEXT NOT NULL,
    requested_by TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN (
            'pending', 'confirmed',
            'rejected', 'cancelled'
        )),
    requires_acceptance INTEGER NOT NULL DEFAULT 0
        CHECK (requires_acceptance IN (0, 1)),
    revision_number INTEGER NOT NULL DEFAULT 1
        CHECK (revision_number > 0),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    CHECK (end_time > start_time),

    FOREIGN KEY (specialist_id)
        REFERENCES specialist_profiles(specialist_id),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    FOREIGN KEY (requested_by)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS client_acceptances (
    acceptance_id TEXT PRIMARY KEY NOT NULL,
    reservation_id TEXT NOT NULL,
    specialist_id TEXT NOT NULL,
    reservation_revision INTEGER NOT NULL
        CHECK (reservation_revision > 0),
    client_id TEXT NOT NULL,
    decision TEXT NOT NULL
        CHECK (decision IN ('accepted', 'rejected')),
    comments TEXT,
    decision_date TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (reservation_id)
        REFERENCES specialist_reservations(reservation_id),

    FOREIGN KEY (specialist_id)
        REFERENCES specialist_profiles(specialist_id),

    FOREIGN KEY (client_id)
        REFERENCES persons(person_id)
);

-- ==========================================
-- 5. FIELD INSPECTION
-- ==========================================

CREATE TABLE IF NOT EXISTS inspection_records (
    inspection_id TEXT PRIMARY KEY NOT NULL,
    project_id TEXT NOT NULL,
    inspector_id TEXT NOT NULL,
    title TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft', 'submitted', 'signed'
        )),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    FOREIGN KEY (inspector_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS inspection_revisions (
    revision_id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT NOT NULL,
    revision_number INTEGER NOT NULL
        CHECK (revision_number > 0),
    parent_revision_id TEXT,
    content TEXT NOT NULL,
    content_hash TEXT NOT NULL,
    is_signed INTEGER NOT NULL DEFAULT 0
        CHECK (is_signed IN (0, 1)),
    created_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (inspection_id)
        REFERENCES inspection_records(inspection_id),

    FOREIGN KEY (parent_revision_id)
        REFERENCES inspection_revisions(revision_id),

    FOREIGN KEY (created_by)
        REFERENCES persons(person_id),

    UNIQUE (inspection_id, revision_number),
    UNIQUE (inspection_id, revision_id),

    FOREIGN KEY (inspection_id, parent_revision_id)
        REFERENCES inspection_revisions(
            inspection_id, revision_id
        )
);

CREATE TABLE IF NOT EXISTS client_signatures (
    signature_id TEXT PRIMARY KEY NOT NULL,
    revision_id TEXT NOT NULL UNIQUE,
    client_id TEXT NOT NULL,
    signature_data TEXT NOT NULL,
    signed_content_hash TEXT NOT NULL,
    signed_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (revision_id)
        REFERENCES inspection_revisions(revision_id),

    FOREIGN KEY (client_id)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS sync_submissions (
    submission_id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT,
    submitted_by TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    base_revision_id TEXT,
    payload TEXT NOT NULL,
    payload_hash TEXT NOT NULL,
    sync_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (sync_status IN (
            'pending', 'synced', 'conflict', 'failed'
        )),
    result_revision_id TEXT,
    submitted_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (inspection_id)
        REFERENCES inspection_records(inspection_id),

    FOREIGN KEY (submitted_by)
        REFERENCES persons(person_id),

    FOREIGN KEY (base_revision_id)
        REFERENCES inspection_revisions(revision_id),

    FOREIGN KEY (result_revision_id)
        REFERENCES inspection_revisions(revision_id),

    UNIQUE (submitted_by, idempotency_key)
);

-- ==========================================
-- 6. ACCESS GOVERNANCE
-- ==========================================

CREATE TABLE IF NOT EXISTS access_policies (
    policy_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT NOT NULL,
    project_id TEXT,
    resource_id TEXT,
    permission TEXT NOT NULL,
    effect TEXT NOT NULL
        CHECK (effect IN ('allow', 'deny')),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    CHECK (
        project_id IS NOT NULL
        OR resource_id IS NOT NULL
    ),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id),

    FOREIGN KEY (resource_id)
        REFERENCES knowledge_resources(resource_id)
);

CREATE TABLE IF NOT EXISTS authority_statements (
    authority_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT NOT NULL,
    project_id TEXT,
    source TEXT NOT NULL,
    authority_type TEXT NOT NULL,
    authority_value TEXT NOT NULL,
    valid_from TEXT NOT NULL,
    valid_until TEXT,
    recorded_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    CHECK (
        valid_until IS NULL
        OR valid_until >= valid_from
    ),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id),

    FOREIGN KEY (project_id)
        REFERENCES projects(project_id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
    audit_id TEXT PRIMARY KEY NOT NULL,
    person_id TEXT,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT,
    details TEXT,
    created_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    FOREIGN KEY (person_id)
        REFERENCES persons(person_id)
);

-- ==========================================
-- 7. MANAGEMENT REPORTING
-- ==========================================

CREATE TABLE IF NOT EXISTS management_reports (
    report_id TEXT PRIMARY KEY NOT NULL,
    generated_by TEXT NOT NULL,
    report_type TEXT NOT NULL,
    period_start TEXT NOT NULL,
    period_end TEXT NOT NULL,
    generated_at TEXT NOT NULL DEFAULT (
        strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
    ),

    CHECK (period_end >= period_start),

    FOREIGN KEY (generated_by)
        REFERENCES persons(person_id)
);

CREATE TABLE IF NOT EXISTS report_metrics (
    metric_id TEXT PRIMARY KEY NOT NULL,
    report_id TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    metric_value REAL NOT NULL,
    disclosure_status TEXT NOT NULL
        DEFAULT 'restricted'
        CHECK (disclosure_status IN (
            'restricted', 'authorised'
        )),

    FOREIGN KEY (report_id)
        REFERENCES management_reports(report_id)
);

-- ==========================================
-- 8. DATABASE INDEXES
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_membership_project
ON project_memberships(project_id);

CREATE INDEX IF NOT EXISTS idx_document_resource_status
ON document_versions(resource_id, status);

CREATE INDEX IF NOT EXISTS idx_review_version
ON review_decisions(version_id);

CREATE INDEX IF NOT EXISTS idx_certification_specialist
ON certifications(specialist_id, expiry_date);

CREATE INDEX IF NOT EXISTS idx_reservation_availability
ON specialist_reservations(
    specialist_id, status, start_time, end_time
);

CREATE INDEX IF NOT EXISTS idx_reservation_project
ON specialist_reservations(project_id);

CREATE INDEX IF NOT EXISTS idx_acceptance_reservation
ON client_acceptances(reservation_id);

CREATE INDEX IF NOT EXISTS idx_inspection_project
ON inspection_records(project_id);

CREATE INDEX IF NOT EXISTS idx_access_policy
ON access_policies(person_id, project_id, resource_id);

CREATE INDEX IF NOT EXISTS idx_authority_person
ON authority_statements(person_id);

CREATE INDEX IF NOT EXISTS idx_audit_entity
ON audit_logs(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_report_metrics
ON report_metrics(report_id);


-- Prevent overlapping reservations on INSERT

CREATE TRIGGER IF NOT EXISTS prevent_booking_overlap_insert
BEFORE INSERT ON specialist_reservations
WHEN NEW.status = 'confirmed'
BEGIN
    SELECT RAISE(ABORT, 'Specialist reservation overlaps')
    WHERE EXISTS (
        SELECT 1
        FROM specialist_reservations
        WHERE specialist_id = NEW.specialist_id
          AND status = 'confirmed'
          AND start_time < NEW.end_time
          AND end_time > NEW.start_time
    );
END;

-- Prevent overlapping reservations on UPDATE

CREATE TRIGGER IF NOT EXISTS prevent_booking_overlap_update
BEFORE UPDATE ON specialist_reservations
WHEN NEW.status = 'confirmed'
BEGIN
    SELECT RAISE(ABORT, 'Specialist reservation overlaps')
    WHERE EXISTS (
        SELECT 1
        FROM specialist_reservations
        WHERE specialist_id = NEW.specialist_id
          AND reservation_id != OLD.reservation_id
          AND status = 'confirmed'
          AND start_time < NEW.end_time
          AND end_time > NEW.start_time
    );
END;


CREATE TRIGGER IF NOT EXISTS protect_signed_revision_update
BEFORE UPDATE ON inspection_revisions
WHEN OLD.is_signed = 1
BEGIN
    SELECT RAISE(
        ABORT,
        'Signed inspection revisions cannot be modified'
    );
END;

CREATE TRIGGER IF NOT EXISTS protect_signed_revision_delete
BEFORE DELETE ON inspection_revisions
WHEN OLD.is_signed = 1
BEGIN
    SELECT RAISE(
        ABORT,
        'Signed inspection revisions cannot be deleted'
    );
END;

CREATE TRIGGER IF NOT EXISTS protect_signature_update
BEFORE UPDATE ON client_signatures
BEGIN
    SELECT RAISE(ABORT, 'Signatures cannot be modified');
END;

CREATE TRIGGER IF NOT EXISTS protect_signature_delete
BEFORE DELETE ON client_signatures
BEGIN
    SELECT RAISE(ABORT, 'Signatures cannot be deleted');
END;

CREATE TRIGGER IF NOT EXISTS protect_published_document_update
BEFORE UPDATE ON document_versions
WHEN OLD.status = 'published'
BEGIN
    SELECT RAISE(
        ABORT,
        'Published document versions cannot be modified'
    );
END;

CREATE TRIGGER IF NOT EXISTS protect_published_document_delete
BEFORE DELETE ON document_versions
WHEN OLD.status = 'published'
BEGIN
    SELECT RAISE(
        ABORT,
        'Published document versions cannot be deleted'
    );
END;

CREATE TRIGGER IF NOT EXISTS protect_audit_update
BEFORE UPDATE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'Audit records cannot be modified');
END;

CREATE TRIGGER IF NOT EXISTS protect_audit_delete
BEFORE DELETE ON audit_logs
BEGIN
    SELECT RAISE(ABORT, 'Audit records cannot be deleted');
END;
