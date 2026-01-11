const { Pool } = require("pg")
const fs = require("fs")
const path = require("path")
require("dotenv").config()

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
})

async function runMigrations() {
  const client = await pool.connect()

  try {
    console.log("🔄 Running database migrations...")

    const migrations = [
      "001_initial_schema.sql",
      "002_cycle_tracking.sql",
      "003_pcos_tracking.sql",
      "004_fitness_nutrition.sql",
      "005_mental_health.sql",
      "006_safety_emergency.sql",
      "007_community_ai.sql",
      "008_monetization.sql",
      "009_admin.sql",
    ]

    await client.query("BEGIN")

    for (const migrationFile of migrations) {
      const filePath = path.join(__dirname, "../src/lib/db/migrations", migrationFile)
      console.log(`  Running ${migrationFile}...`)
      
      const sql = fs.readFileSync(filePath, "utf8")

      // Remove single-line comments (but preserve dollar-quoted strings)
      let cleanedSql = sql.replace(/--[^\r\n]*/g, "")
      
      // Split SQL statements properly, handling dollar-quoted strings
      const statements = []
      let currentStatement = ""
      let inDollarQuote = false
      let dollarTag = ""
      let i = 0
      
      while (i < cleanedSql.length) {
        const char = cleanedSql[i]
        const nextChar = cleanedSql[i + 1]
        
        // Check for dollar-quoted strings ($$ or $tag$)
        if (char === '$' && !inDollarQuote) {
          // Find the closing $
          let j = i + 1
          while (j < cleanedSql.length && cleanedSql[j] !== '$') {
            j++
          }
          if (j < cleanedSql.length) {
            dollarTag = cleanedSql.substring(i, j + 1)
            inDollarQuote = true
            currentStatement += dollarTag
            i = j + 1
            continue
          }
        } else if (inDollarQuote && cleanedSql.substring(i).startsWith(dollarTag)) {
          currentStatement += dollarTag
          i += dollarTag.length
          inDollarQuote = false
          dollarTag = ""
          continue
        }
        
        // If we're inside a dollar-quoted string, just add the character
        if (inDollarQuote) {
          currentStatement += char
          i++
          continue
        }
        
        // Check for statement terminator (semicolon outside quotes)
        if (char === ';') {
          const trimmed = currentStatement.trim()
          if (trimmed.length > 0) {
            statements.push(trimmed)
          }
          currentStatement = ""
        } else {
          currentStatement += char
        }
        i++
      }
      
      // Add the last statement if any
      const lastTrimmed = currentStatement.trim()
      if (lastTrimmed.length > 0) {
        statements.push(lastTrimmed)
      }

      // Execute each statement
      for (const statement of statements) {
        if (statement.trim() && !statement.match(/^\s*$/)) {
          try {
            await client.query(statement)
          } catch (err) {
            console.error(`Error executing statement: ${statement.substring(0, 100)}...`)
            throw err
          }
        }
      }
    }

    await client.query("COMMIT")
    console.log("✅ All migrations completed successfully!")
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("❌ Migration failed:", error)
    process.exit(1)
  } finally {
    client.release()
    await pool.end()
  }
}

runMigrations()
