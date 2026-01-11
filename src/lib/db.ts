import { Pool } from "pg"

// Lazy initialization for Next.js serverless compatibility
let pool: Pool | null = null

function getPool(): Pool {
  if (!pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error("DATABASE_URL environment variable is not set")
    }

    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    })

    // Handle connection errors gracefully (don't exit process in serverless)
    pool.on("error", (err) => {
      console.error("❌ Unexpected error on idle database client", err)
      // Don't exit in serverless environment - just log the error
    })
  }

  return pool
}

// Helper function to execute queries
export async function query(text: string, params?: any[]): Promise<any> {
  const start = Date.now()
  const dbPool = getPool()
  
  try {
    const res = await dbPool.query(text, params)
    const duration = Date.now() - start
    
    // Only log in development to avoid noise in production
    if (process.env.NODE_ENV === "development") {
      console.log("Executed query", { 
        text: text.substring(0, 100), 
        duration, 
        rows: res.rowCount 
      })
    }
    
    return res
  } catch (error) {
    console.error("Database query error", { 
      text: text.substring(0, 100), 
      error: error instanceof Error ? error.message : error 
    })
    throw error
  }
}

export default getPool()
