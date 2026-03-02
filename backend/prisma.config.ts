/// <reference types="node" />

import { defineConfig } from '@prisma/config'

const databaseUrl = process.env.DATABASE_URL
  || "postgresql://postgres:1234@localhost:5432/ndis_sc_tool"

export default defineConfig({
  migrations: {
    seed: './prisma/seed.ts',
  },
  datasource: {
    url: databaseUrl
  }

})