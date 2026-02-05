import type { Knex } from "knex";
import bcrypt from "bcrypt";

export async function up(knex: Knex): Promise<void> {
  // ... existing table creation ...

  // Seed demo users with properly hashed passwords
  const demoHash = await bcrypt.hash('demo', 10);
  
  const schools = await knex("app.school").select("id").limit(1);
  
  if (schools.length > 0) {
    const schoolId = schools[0].id;
    
    // Demo teacher
    await knex.raw(`
      INSERT INTO app.teacher (first_name, last_name, email, school_id, password_hash, role, level)
      VALUES ('Demo', 'Teacher', 'demo.teacher@school.com', ?, ?, 'teacher', 'school')
      ON CONFLICT (email) DO NOTHING
    `, [schoolId, demoHash]);
    
    // Demo school admin
    await knex("app.admin").insert({
      first_name: 'Demo',
      last_name: 'School Admin',
      email: 'demo.schooladmin@school.com',
      school_id: schoolId,
      password_hash: demoHash,
      role: 'admin',
      level: 'school'
    }).onConflict('email').ignore();
    
    // Demo municipality admin
    await knex("app.admin").insert({
      first_name: 'Demo',
      last_name: 'Municipality Admin',
      email: 'demo.municipalityadmin@school.com',
      municipality_id: 1,
      password_hash: demoHash,
      role: 'admin',
      level: 'municipality'
    }).onConflict('email').ignore();
    
    // Demo parent
    await knex("app.parent").insert({
      first_name: 'Demo',
      last_name: 'Parent',
      email: 'demo.parent@school.com',
      school_id: schoolId,
      password_hash: demoHash,
      role: 'parent',
      level: 'school'
    }).onConflict('email').ignore();
  }
}