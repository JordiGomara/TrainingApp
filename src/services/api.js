// Client de l'Apps Script (apps-script/Code.gs).
// A Cordova fa servir cordova-plugin-advanced-http (sense CORS); al navegador, fetch.
// Apps Script respon amb un 302 cap a googleusercontent.com: cal seguir la redirecció.

const CONFIG_KEY = 'ta:config'
const TIMEOUT_MS = 30000

export function getConfig () {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY)) || { url: '', token: '' }
  } catch {
    return { url: '', token: '' }
  }
}

export function setConfig ({ url, token }) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify({ url: (url || '').trim(), token: (token || '').trim() }))
}

export function isConfigured () {
  const { url, token } = getConfig()
  return Boolean(url && token)
}

export class ApiError extends Error {
  constructor (message, code) {
    super(message)
    this.code = code // 'unauthorized' | 'network' | 'config' | 'server'
  }
}

function cordovaHttp () {
  return window.cordova?.plugin?.http || null
}

function parse (text) {
  let data
  try {
    data = typeof text === 'string' ? JSON.parse(text) : text
  } catch {
    // Apps Script retorna HTML quan l'script peta o el desplegament no és accessible
    throw new ApiError('Resposta inesperada del servidor (no és JSON). Revisa el desplegament de l\'Apps Script.', 'server')
  }
  if (data && data.error) {
    if (data.error === 'unauthorized') throw new ApiError('Token incorrecte.', 'unauthorized')
    throw new ApiError(`Error del servidor: ${data.error}`, 'server')
  }
  return data
}

function request (method, { params = {}, body = null } = {}) {
  const { url, token } = getConfig()
  if (!url || !token) return Promise.reject(new ApiError('Falta configurar la URL i el token.', 'config'))

  const http = cordovaHttp()

  if (http) {
    return new Promise((resolve, reject) => {
      const options = method === 'GET'
        ? { method: 'get', params: { ...params, token }, responseType: 'text', timeout: TIMEOUT_MS / 1000 }
        : {
            method: 'post',
            data: JSON.stringify({ ...body, token }),
            serializer: 'utf8',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            responseType: 'text',
            timeout: TIMEOUT_MS / 1000
          }
      http.setFollowRedirect(true)
      http.sendRequest(url, options,
        res => {
          try { resolve(parse(res.data)) } catch (e) { reject(e) }
        },
        err => reject(new ApiError(err.error || 'Error de xarxa', err.status > 0 ? 'server' : 'network'))
      )
    })
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  let fetchUrl = url
  const init = { method, redirect: 'follow', signal: controller.signal }

  if (method === 'GET') {
    fetchUrl += '?' + new URLSearchParams({ ...params, token }).toString()
  } else {
    // text/plain evita el preflight CORS, que Apps Script no respon
    init.headers = { 'Content-Type': 'text/plain;charset=utf-8' }
    init.body = JSON.stringify({ ...body, token })
  }

  return fetch(fetchUrl, init)
    .then(res => res.text())
    .then(parse)
    .catch(e => {
      if (e instanceof ApiError) throw e
      throw new ApiError('No hi ha connexió amb el servidor.', 'network')
    })
    .finally(() => clearTimeout(timer))
}

export const api = {
  ping: () => request('GET', { params: { action: 'ping' } }),
  fetchAll: () => request('GET'),
  push: ({ exercici = null, registres = [] }) => request('POST', { body: { exercici, registres } })
}
