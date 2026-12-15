import { useContext, useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { X, Plus, Trash2 } from 'lucide-react'
import { Store, types, money, number } from './ui'
import { api, save, options, message } from './api'

const defaults = {
    products: { name: '', category_id: '', price: '', description: '' },
    categories: { name: '', description: '' },
    users: { name: '', email: '', password: '' },
    orders: { user_id: '', status: 'pending' },
    'order-items': { order_id: '', product_id: '', quantity: 1 },
}

export default function Editor({ type, record, mode, initial }) {
    const { close, saved } = useContext(Store)
    const ref = useRef()
    const navigate = useNavigate()
    const { pathname } = useLocation()
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')
    const [image, setImage] = useState(null)
    const [preview, setPreview] = useState(record?.image_url)
    const [lists, setLists] = useState({})
    const [ready, setReady] = useState(mode === 'delete')
    const [items, setItems] = useState([])
    const [form, setForm] = useState(() =>
        Object.fromEntries(
            Object.entries(defaults[type]).map(([key, value]) => [
                key,
                record?.[key] ?? initial[key] ?? value,
            ]),
        ),
    )
    const removing = mode === 'delete'
    const label = types[type][1]
    const action = removing ? 'Delete' : record ? 'Edit' : 'New'
    const catalog = ['products', 'categories'].includes(type)

    useEffect(() => {
        const modal = ref.current
        modal.showModal()
        return () => modal.close()
    }, [])
    useEffect(() => {
        if (removing) return
        const ctrl = new AbortController()
        const keys =
            {
                products: ['categories'],
                orders: record ? ['users'] : ['users', 'products'],
                'order-items': ['orders', 'products'],
            }[type] || []
        Promise.all(keys.map(async (key) => [key, await options(key, ctrl.signal)]))
            .then((entries) => {
                setLists(Object.fromEntries(entries))
                setReady(true)
            })
            .catch((e) => {
                if (!ctrl.signal.aborted) setError(message(e))
            })
        return () => ctrl.abort()
    }, [type, record, removing])
    useEffect(() => {
        if (!image) {
            setPreview(record?.image_url)
            return
        }
        const url = URL.createObjectURL(image)
        setPreview(url)
        return () => URL.revokeObjectURL(url)
    }, [image, record])
    function bind(key) {
        return { value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) }
    }
    function select(key, title, source) {
        const list = lists[source]
        return (
            <label>
                {title}
                <select {...bind(key)} required>
                    <option value="">
                        {!list
                            ? 'Loading…'
                            : !list.length
                              ? 'Create a ' + types[source][1] + ' first'
                              : 'Select ' + title.toLowerCase()}
                    </option>
                    {list?.map((r) => (
                        <option key={r.id} value={r.id}>
                            {source === 'orders'
                                ? number(r.id) + ' · ' + r.customer.name
                                : r.name +
                                  (source === 'products'
                                      ? ' · ' + money(r.price)
                                      : source === 'users'
                                        ? ' · ' + r.email
                                        : '')}
                        </option>
                    ))}
                </select>
            </label>
        )
    }
    function updateLine(index, key, value) {
        setItems(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)))
    }
    const unitPrice = (id) => lists.products?.find((item) => item.id === Number(id))?.price || 0
    async function submit(e) {
        e.preventDefault()
        if (busy) return
        setBusy(true)
        setError('')
        try {
            if (removing) {
                await api.delete(type + '/' + record.id)
                if (pathname === '/' + type + '/' + record.id) navigate('/' + type, { replace: true })
            } else {
                const payload = { ...form }
                if (record && type === 'users' && !payload.password) delete payload.password
                if (type === 'orders' && !record) payload.items = items
                const result = await save(type, record, payload, image)
                if (type === 'orders' && !record) navigate('/orders/' + result.data.data.id)
            }
            saved(
                types[type][1][0].toUpperCase() +
                    label.slice(1) +
                    (removing ? ' deleted' : record ? ' updated' : ' created'),
            )
        } catch (e) {
            setError(message(e))
            setBusy(false)
        }
    }
    return (
        <dialog
            ref={ref}
            aria-labelledby="editor-title"
            onCancel={(e) => {
                e.preventDefault()
                if (!busy) close()
            }}
        >
            <form onSubmit={submit}>
                <div className="row">
                    <h2 id="editor-title">
                        {action} {label}
                    </h2>
                    <button
                        className="icon"
                        type="button"
                        aria-label="Close"
                        disabled={busy}
                        onClick={close}
                    >
                        <X />
                    </button>
                </div>
                {removing ? (
                    <p>
                        Delete{' '}
                        <strong>
                            {record.name || record.product_name || 'order ' + number(record.id)}
                        </strong>
                        {type === 'orders' ? ' and all its items' : ''}? This cannot be undone.
                    </p>
                ) : (
                    <>
                        {(catalog || type === 'users') && (
                            <label>
                                Name
                                <input {...bind('name')} required maxLength={120} />
                            </label>
                        )}
                        {type === 'users' && (
                            <>
                                <label>
                                    Email
                                    <input type="email" {...bind('email')} required maxLength={255} />
                                </label>
                                <label>
                                    Password {record ? '(leave blank to keep)' : ''}
                                    <input
                                        type="password"
                                        autoComplete="new-password"
                                        {...bind('password')}
                                        required={!record}
                                        minLength={8}
                                        maxLength={72}
                                        placeholder="At least 8 characters"
                                    />
                                </label>
                            </>
                        )}
                        {type === 'products' && (
                            <>
                                {select('category_id', 'Category', 'categories')}
                                <label>
                                    Price (USD)
                                    <input
                                        type="number"
                                        {...bind('price')}
                                        min="0"
                                        max="99999999.99"
                                        step="0.01"
                                        required
                                    />
                                </label>
                            </>
                        )}
                        {catalog && (
                            <>
                                <label>
                                    Description
                                    <textarea {...bind('description')} rows="3" maxLength={2000} />
                                </label>
                                <label>
                                    Image · JPG, PNG or WebP up to 2 MB
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={(e) => setImage(e.target.files[0])}
                                    />
                                </label>
                                {preview && (
                                    <img className="preview" src={preview} alt="Image preview" />
                                )}
                            </>
                        )}
                        {type === 'orders' && (
                            <>
                                {select('user_id', 'Customer', 'users')}
                                <label>
                                    Status
                                    <select {...bind('status')}>
                                        <option value="pending">Pending</option>
                                        <option value="processing">Processing</option>
                                        <option value="completed">Completed</option>
                                    </select>
                                </label>
                                {!record && (
                                    <>
                                        <div className="row">
                                            <strong>Items</strong>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setItems([...items, { product_id: '', quantity: 1 }])
                                                }
                                                disabled={
                                                    !lists.products?.length ||
                                                    items.length >= Math.min(100, lists.products.length)
                                                }
                                            >
                                                <Plus />
                                                Add item
                                            </button>
                                        </div>
                                        {items.map((item, i) => (
                                            <div className="line" key={i}>
                                                <label>
                                                    Product
                                                    <select
                                                        required
                                                        value={item.product_id}
                                                        onChange={(e) =>
                                                            updateLine(i, 'product_id', e.target.value)
                                                        }
                                                    >
                                                        <option value="">Choose product</option>
                                                        {lists.products.map((p) => (
                                                            <option
                                                                disabled={items.some(
                                                                    (other, j) =>
                                                                        i !== j &&
                                                                        Number(other.product_id) ===
                                                                            p.id,
                                                                )}
                                                                key={p.id}
                                                                value={p.id}
                                                            >
                                                                {p.name} · {money(p.price)}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </label>
                                                <label>
                                                    Qty
                                                    <input
                                                        type="number"
                                                        required
                                                        min="1"
                                                        max="9999"
                                                        value={item.quantity}
                                                        onChange={(e) =>
                                                            updateLine(i, 'quantity', e.target.value)
                                                        }
                                                    />
                                                </label>
                                                <button
                                                    className="icon danger"
                                                    type="button"
                                                    aria-label="Remove item"
                                                    onClick={() =>
                                                        setItems(items.filter((_, j) => j !== i))
                                                    }
                                                >
                                                    <Trash2 />
                                                </button>
                                            </div>
                                        ))}
                                        <div className="row">
                                            <span>Order total</span>
                                            <strong>
                                                {money(
                                                    items.reduce(
                                                        (total, item) =>
                                                            total +
                                                            unitPrice(item.product_id) * item.quantity,
                                                        0,
                                                    ),
                                                )}
                                            </strong>
                                        </div>
                                    </>
                                )}
                            </>
                        )}
                        {type === 'order-items' && (
                            <>
                                {select('order_id', 'Order', 'orders')}
                                {select('product_id', 'Product', 'products')}
                                <label>
                                    Quantity
                                    <input
                                        {...bind('quantity')}
                                        type="number"
                                        required
                                        min="1"
                                        max="9999"
                                    />
                                </label>
                                <div className="row">
                                    <span>Subtotal</span>
                                    <strong>
                                        {money(
                                            (record && record.product_id === Number(form.product_id)
                                                ? record.price
                                                : unitPrice(form.product_id)) * form.quantity,
                                        )}
                                    </strong>
                                </div>
                            </>
                        )}
                    </>
                )}
                {error && (
                    <div className="error" role="alert">
                        {error}
                    </div>
                )}
                <footer>
                    <button type="button" disabled={busy} onClick={close}>
                        Cancel
                    </button>
                    <button className={removing ? 'destructive' : 'primary'} disabled={busy || !ready}>
                        {busy
                            ? 'Saving…'
                            : removing
                              ? 'Delete'
                              : record
                                ? 'Save changes'
                                : 'Create ' + label}
                    </button>
                </footer>
            </form>
        </dialog>
    )
}
