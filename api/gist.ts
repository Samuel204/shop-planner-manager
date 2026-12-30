import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createHash, timingSafeEqual } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import { GIST_FILENAME, isPlannerState } from '../src/planner.js'

const COOKIE = '__Host-planner_session'
const SESSION_SECONDS = 60 * 60 * 24 * 7
const MAX_BYTES = 500_000

function digest(value: string) {
    return createHash('sha256').update(value).digest()
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
    res.setHeader('Cache-Control', 'no-store')

    const method = req.method
    if (method !== 'GET' && method !== 'POST' && method !== 'PUT') {
        res.setHeader('Allow', 'GET, POST, PUT')
        return res.status(405).json({ error: 'Metodo non consentito.' })
    }

    const origin = process.env.PLANNER_ORIGIN
    const code = process.env.PLANNER_ACCESS_CODE
    const secret = process.env.PLANNER_SESSION_SECRET
    const token = process.env.GITHUB_GIST_TOKEN
    const gistId = process.env.GITHUB_GIST_ID
    const gistFilename = process.env.GITHUB_GIST_FILENAME?.trim() || GIST_FILENAME

    if (!origin || !code || !secret || !token || !gistId) {
        return res.status(503).json({ error: 'Sincronizzazione non configurata.' })
    }

    if (method !== 'GET') {
        if (req.headers.origin !== origin) {
            return res.status(403).json({ error: 'Origine non consentita.' })
        }
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') {
            return res.status(415).json({ error: 'È richiesto un corpo JSON.' })
        }
    }

    const key = new TextEncoder().encode(secret)

    if (method === 'POST') {
        const body = req.body as { code?: unknown } | null | undefined
        const submitted = body?.code

        if (
            typeof submitted !== 'string' ||
            submitted.length > 256 ||
            !timingSafeEqual(digest(submitted), digest(code))
        ) {
            return res.status(401).json({ error: 'Codice di accesso non valido.' })
        }

        const session = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuer('shop-planner')
            .setAudience('gist-sync')
            .setExpirationTime(`${SESSION_SECONDS}s`)
            .sign(key)

        res.setHeader(
            'Set-Cookie',
            `${COOKIE}=${session}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_SECONDS}`,
        )
        return res.status(204).end()
    }

    try {
        await jwtVerify(req.cookies[COOKIE] ?? '', key, {
            algorithms: ['HS256'],
            issuer: 'shop-planner',
            audience: 'gist-sync',
        })
    } catch {
        return res.status(401).json({ error: 'Accedi per sincronizzare il planner.' })
    }

    const url = `https://api.github.com/gists/${encodeURIComponent(gistId)}`
    const headers = {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
    }

    try {
        if (method === 'PUT') {
            const state: unknown = req.body
            if (!isPlannerState(state)) {
                return res.status(400).json({ error: 'Formato del planner non valido.' })
            }

            const content = JSON.stringify(state)
            if (Buffer.byteLength(content, 'utf8') > MAX_BYTES) {
                return res.status(413).json({ error: 'Il planner è troppo grande.' })
            }

            const response = await fetch(url, {
                method: 'PATCH',
                redirect: 'error',
                headers: { ...headers, 'Content-Type': 'application/json' },
                body: JSON.stringify({ files: { [gistFilename]: { content } } }),
            })

            if (!response.ok) {
                return res.status(502).json({ error: 'Impossibile salvare il Gist.' })
            }
            return res.status(204).end()
        }

        const response = await fetch(url, { headers, redirect: 'error' })
        if (!response.ok) {
            return res.status(502).json({ error: 'Impossibile leggere il Gist.' })
        }

        const gist = await response.json() as {
            files?: Record<string, { content?: string; truncated?: boolean }>
        }
        const file = gist.files?.[gistFilename]

        if (!file) {
            return res.status(502).json({
                error: 'File del planner non trovato nel Gist. Verifica che GITHUB_GIST_FILENAME corrisponda al nome esatto del file.',
            })
        }

        if (file.truncated || typeof file.content !== 'string') {
            return res.status(502).json({ error: 'File del planner incompleto nel Gist.' })
        }

        const state: unknown = JSON.parse(file.content)
        if (!isPlannerState(state)) {
            return res.status(502).json({ error: 'Il Gist non contiene un planner valido.' })
        }

        return res.status(200).json(state)
    } catch {
        return res.status(502).json({ error: 'Sincronizzazione con GitHub non riuscita.' })
    }
}