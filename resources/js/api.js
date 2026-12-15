import axios from 'axios'
import { useEffect, useState } from 'react'

export const api = axios.create({
    baseURL: '/api',
    headers: { Accept: 'application/json' },
    timeout: 15000,
})

export function message(error) {
    const body = error.response?.data
    return (
        Object.values(body?.errors || {})
            .flat()
            .join(' ') ||
        body?.message ||
        error.message
    )
}

// Cancel stale requests when the page, filter or selected record changes.
export function useApi(url, version) {
    const [state, setState] = useState({})
    const key = url + ':' + version
    useEffect(() => {
        const cancel = new AbortController()
        api.get(url, { signal: cancel.signal })
            .then(({ data }) => setState({ key, data }))
            .catch((error) => {
                if (!axios.isCancel(error)) setState({ key, error: message(error) })
            })
        return () => cancel.abort()
    }, [url, key])
    return state.key === key ? state : { loading: true }
}

// The API paginates every collection. Include records beyond page one in selectors.
export async function options(type, signal) {
    const rows = []
    let page = 1
    while (true) {
        const { data } = await api.get(type, { params: { per_page: 100, page }, signal })
        rows.push(...data.data)
        if (page >= data.meta.last_page) return rows
        page++
    }
}

export async function save(type, record, fields, image) {
    const url = record ? type + '/' + record.id : type
    if (['products', 'categories'].includes(type)) {
        const data = new FormData()
        Object.entries(fields).forEach(([key, value]) => data.append(key, value ?? ''))
        if (image) data.append('image', image)
        if (record) data.append('_method', 'PATCH')
        return api.post(url, data)
    }
    return record ? api.patch(url, fields) : api.post(url, fields)
}
