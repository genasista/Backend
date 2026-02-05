import bcrypt from "bcrypt";
import { getDb } from "@core/db";
import { jose } from "@core/auth/jose";
import { ensureKey } from "@core/auth/keys"; // Use shared key

interface LoginParams {
  email: string;
  password: string;
  school_id: number;
}

interface AuthUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  role: string;
  level: string;
  school_id?: number;
  municipality_id?: number;
  password_hash: string;
}

export async function login(params: LoginParams) {
  const { email, password, school_id } = params;
  const db = getDb();

  console.log("[auth] Login attempt:", { email, school_id });

  // Try to find user in teacher, admin, parent, or student tables
  let user: AuthUser | null = null;

  // 1. Check teacher table
  const teacherResult = await db.query(
    `SELECT * FROM app.teacher WHERE email = $1 AND school_id = $2`,
    [email, school_id]
  );

  if (teacherResult.rows[0]?.password_hash) {
    user = teacherResult.rows[0];
    console.log("[auth] Found in teacher table");
  }

  // 2. Check admin table
  if (!user) {
    const adminResult = await db.query(
      `SELECT * FROM app.admin WHERE email = $1`,
      [email]
    );

    const admin = adminResult.rows[0];
    if (admin?.password_hash) {
      if (admin.level === "municipality" || admin.school_id === school_id) {
        user = admin;
        console.log("[auth] Found in admin table, level:", admin.level);
      }
    }
  }

  // 3. Check parent table
  if (!user) {
    const parentResult = await db.query(
      `SELECT * FROM app.parent WHERE email = $1 AND school_id = $2`,
      [email, school_id]
    );

    if (parentResult.rows[0]?.password_hash) {
      user = parentResult.rows[0];
      console.log("[auth] Found in parent table");
    }
  }

  // 4. Check student table
  if (!user) {
    const studentResult = await db.query(
      `SELECT * FROM app.student WHERE email = $1 AND school_id = $2`,
      [email, school_id]
    );

    if (studentResult.rows[0]?.password_hash) {
      user = studentResult.rows[0];
      console.log("[auth] Found in student table");
    }
  }

  if (!user) {
    console.log("[auth] User not found in any table");
    throw new Error("Felaktigt email, lösenord eller skola");
  }

  console.log("[auth] User found:", { 
    id: user.id, 
    email: user.email,
    role: user.role,
    level: user.level,
    hasHash: !!user.password_hash,
    hashLength: user.password_hash?.length || 0
  });

  // Verify password
  const passwordMatch = await bcrypt.compare(password, user.password_hash);
  console.log("[auth] Password match:", passwordMatch);

  if (!passwordMatch) {
    throw new Error("Felaktigt email eller lösenord");
  }

  console.log("[auth] Login successful!");

  // Generate JWT with SAME structure and key as devIssuer
  const iss = process.env.AUTH_ISSUER || "http://localhost:3001";
  const aud = process.env.AUTH_AUDIENCE || "genassista-api";

  const { SignJWT } = await jose();
  const { privateKey, kid } = await ensureKey(); // Use shared key

  const token = await new SignJWT({
    roles: [user.role],
    level: user.level,
    orgId: user.municipality_id?.toString() || user.school_id?.toString(),
    schoolId: user.school_id?.toString(),
  })
    .setProtectedHeader({ alg: "RS256", kid })
    .setIssuer(iss)
    .setAudience(aud)
    .setSubject(user.id.toString())
    .setIssuedAt()
    .setExpirationTime("7d") // Longer than dev tokens
    .sign(privateKey);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      level: user.level,
      schoolId: user.school_id,
    },
    claims: {
      roles: [user.role],
      level: user.level,
      orgId: user.municipality_id?.toString() || user.school_id?.toString() || null,
      schoolId: user.school_id?.toString() || null,
    },
  };
}




// import bcrypt from "bcrypt";
// import { getDb } from "@core/db";
// import { jose } from "@core/auth/jose";

// interface LoginParams {
//   email: string;
//   password: string;
//   school_id: number;
// }

// interface AuthUser {
//   id: number;
//   email: string;
//   first_name: string;
//   last_name: string;
//   role: string;
//   level: string;
//   school_id?: number;
//   municipality_id?: number;
//   password_hash: string;
// }

// // Reuse the same key generation logic from devIssuer
// type KeyBundle = {
//   privateKey: any;
//   publicJwk: any;
//   kid: string;
// };

// let keyPromise: Promise<KeyBundle> | null = null;

// async function ensureKey(): Promise<KeyBundle> {
//   if (!keyPromise) {
//     keyPromise = (async () => {
//       const { generateKeyPair, exportJWK } = await jose();
//       const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
//       const jwk: any = await exportJWK(publicKey);
//       const kid = Math.random().toString(36).slice(2);
//       jwk.kid = kid;
//       jwk.alg = "RS256";
//       jwk.use = "sig";
//       return { privateKey, publicJwk: jwk, kid };
//     })();
//   }
//   return keyPromise;
// }

// export async function login(params: LoginParams) {
//   const { email, password, school_id } = params;
//   const db = getDb();

//   console.log("[auth] Login attempt:", { email, school_id });

//   // Try to find user in teacher, admin, or parent tables
//   let user: AuthUser | null = null;

//   // 1. Check teacher table
//   const teacherResult = await db.query(
//     `SELECT * FROM app.teacher WHERE email = $1 AND school_id = $2`,
//     [email, school_id]
//   );

//   if (teacherResult.rows[0]?.password_hash) {
//     user = teacherResult.rows[0];
//     console.log("[auth] Found in teacher table");
//   }

//   // 2. Check admin table
//   if (!user) {
//     const adminResult = await db.query(
//       `SELECT * FROM app.admin WHERE email = $1`,
//       [email]
//     );

//     const admin = adminResult.rows[0];
//     if (admin?.password_hash) {
//       if (admin.level === "municipality" || admin.school_id === school_id) {
//         user = admin;
//         console.log("[auth] Found in admin table, level:", admin.level);
//       }
//     }
//   }

//   // 3. Check parent table
//   if (!user) {
//     const parentResult = await db.query(
//       `SELECT * FROM app.parent WHERE email = $1 AND school_id = $2`,
//       [email, school_id]
//     );

//     if (parentResult.rows[0]?.password_hash) {
//       user = parentResult.rows[0];
//       console.log("[auth] Found in parent table");
//     }
//   }

//   // 4. Check student table (ADD THIS)
//   if (!user) {
//     const studentResult = await db.query(
//       `SELECT * FROM app.student WHERE email = $1 AND school_id = $2`,
//       [email, school_id]
//     );

//     if (studentResult.rows[0]?.password_hash) {
//       user = studentResult.rows[0];
//       console.log("[auth] Found in student table");
//     }
//   }

//   if (!user) {
//     console.log("[auth] User not found in any table");
//     throw new Error("Felaktigt email, lösenord eller skola");
//   }

//   console.log("[auth] User found:", { 
//     id: user.id, 
//     email: user.email,
//     role: user.role,
//     level: user.level,
//     hasHash: !!user.password_hash,
//     hashLength: user.password_hash?.length || 0
//   });

//   // Verify password
//   const passwordMatch = await bcrypt.compare(password, user.password_hash);
//   console.log("[auth] Password match:", passwordMatch);

//   if (!passwordMatch) {
//     throw new Error("Felaktigt email eller lösenord");
//   }

//   console.log("[auth] Login successful!");

//   // Generate JWT with SAME structure as devIssuer
//   const iss = process.env.AUTH_ISSUER || "http://localhost:3001";
//   const aud = process.env.AUTH_AUDIENCE || "genassista-api";

//   const { SignJWT } = await jose();
//   const { privateKey, kid } = await ensureKey();

//   const token = await new SignJWT({
//     roles: [user.role],
//     level: user.level,
//     orgId: user.municipality_id?.toString() || user.school_id?.toString(),
//     schoolId: user.school_id?.toString(),
//   })
//     .setProtectedHeader({ alg: "RS256", kid })
//     .setIssuer(iss)
//     .setAudience(aud)
//     .setSubject(user.id.toString())
//     .setIssuedAt()
//     .setExpirationTime("7d") // Longer than dev tokens
//     .sign(privateKey);

//   return {
//     token,
//     user: {
//       id: user.id,
//       email: user.email,
//       firstName: user.first_name,
//       lastName: user.last_name,
//       role: user.role,
//       level: user.level,
//       schoolId: user.school_id,
//     },
//     claims: {
//       roles: [user.role],
//       level: user.level,
//       orgId: user.municipality_id?.toString() || user.school_id?.toString() || null,
//       schoolId: user.school_id?.toString() || null,
//     },
//   };
// }


// ______________________________________________________________________________________



// import bcrypt from "bcrypt";
// import { getDb } from "@core/db";
// import { jose } from "@core/auth/jose";

// interface LoginParams {
//   email: string;
//   password: string;
//   school_id: number;
// }

// interface AuthUser {
//   id: number;
//   email: string;
//   first_name: string;
//   last_name: string;
//   role: string;
//   level: string;
//   school_id?: number;
//   municipality_id?: number;
//   password_hash: string;
// }

// // Reuse the same key generation logic from devIssuer
// type KeyBundle = {
//   privateKey: any;
//   publicJwk: any;
//   kid: string;
// };

// let keyPromise: Promise<KeyBundle> | null = null;

// async function ensureKey(): Promise<KeyBundle> {
//   if (!keyPromise) {
//     keyPromise = (async () => {
//       const { generateKeyPair, exportJWK } = await jose();
//       const { publicKey, privateKey } = await generateKeyPair("RS256", { extractable: true });
//       const jwk: any = await exportJWK(publicKey);
//       const kid = Math.random().toString(36).slice(2);
//       jwk.kid = kid;
//       jwk.alg = "RS256";
//       jwk.use = "sig";
//       return { privateKey, publicJwk: jwk, kid };
//     })();
//   }
//   return keyPromise;
// }

// export async function login(params: LoginParams) {
//   const { email, password, school_id } = params;
//   const db = getDb();

//   console.log("[auth] Login attempt:", { email, school_id });

//   // Try to find user in teacher, admin, or parent tables
//   let user: AuthUser | null = null;

//   // 1. Check teacher table
//   const teacherResult = await db.query(
//     `SELECT * FROM app.teacher WHERE email = $1 AND school_id = $2`,
//     [email, school_id]
//   );

//   if (teacherResult.rows[0]?.password_hash) {
//     user = teacherResult.rows[0];
//   }

//   // 2. Check admin table
//   if (!user) {
//     console.log("[auth] User not found");
//     const adminResult = await db.query(
//       `SELECT * FROM app.admin WHERE email = $1`,
//       [email]
//     );

//     const admin = adminResult.rows[0];
//     if (admin?.password_hash) {
//       if (admin.level === "municipality" || admin.school_id === school_id) {
//         user = admin;
//       }
//     }
//   }

//   // 3. Check parent table
//   if (!user) {
//     const parentResult = await db.query(
//       `SELECT * FROM app.parent WHERE email = $1 AND school_id = $2`,
//       [email, school_id]
//     );

//     if (parentResult.rows[0]?.password_hash) {
//       user = parentResult.rows[0];
//     }
//   }

//   if (!user) {
//     throw new Error("Felaktigt email, lösenord eller skola");
//   }

//   // Verify password
//   const passwordMatch = await bcrypt.compare(password, user.password_hash);
//   if (!passwordMatch) {
//     throw new Error("Felaktigt email eller lösenord");
//   }

//   // Generate JWT with SAME structure as devIssuer
//   const iss = process.env.AUTH_ISSUER || "http://localhost:3001";
//   const aud = process.env.AUTH_AUDIENCE || "genassista-api";

//   const { SignJWT } = await jose();
//   const { privateKey, kid } = await ensureKey();

//   const token = await new SignJWT({
//     roles: [user.role],
//     level: user.level,
//     orgId: user.municipality_id?.toString() || user.school_id?.toString(),
//     schoolId: user.school_id?.toString(),
//   })
//     .setProtectedHeader({ alg: "RS256", kid })
//     .setIssuer(iss)
//     .setAudience(aud)
//     .setSubject(user.id.toString())
//     .setIssuedAt()
//     .setExpirationTime("7d") // Longer than dev tokens
//     .sign(privateKey);

//   return {
//     token,
//     user: {
//       id: user.id,
//       email: user.email,
//       firstName: user.first_name,
//       lastName: user.last_name,
//       role: user.role,
//       level: user.level,
//       schoolId: user.school_id,
//     },
//     claims: {
//       roles: [user.role],
//       level: user.level,
//       orgId: user.municipality_id?.toString() || user.school_id?.toString() || null,
//       schoolId: user.school_id?.toString() || null,
//     },
//   };
// }