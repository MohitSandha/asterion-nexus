import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import {
    jwtSecret,
    jwtOptions
} from "../config/security.js";

const dummyHash = bcrypt.hashSync(
    "unused-placeholder",
    10
);

class AuthenticationService {

    constructor(personRepository) {
        this.personRepository = personRepository;
    }

    async login(email, password) {

        // Validate input
        if (
            typeof email !== "string" ||
            !email.trim() ||
            typeof password !== "string" ||
            !password ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return null;
        }

        // Retrieve UserAccount domain model
        const account = await this.personRepository
            .findAccountModelByEmail(email.trim());

        // Verify password
        const hash = account?.passwordHash;

        const validPassword = await bcrypt.compare(
            password,
            hash || dummyHash
        );

        // Check authentication conditions
        if (
            !hash ||
            !validPassword ||
            account.isActive !== true ||
            typeof account.personId !== "string" ||
            !account.personId.trim()
        ) {
            return null;
        }

        // Generate access token
        const token = jwt.sign(
            {
                sub: account.personId,
                accountId: account.accountId

            },
            jwtSecret,
            jwtOptions
        );

        return {
            token
        };
    }
}

export default AuthenticationService;