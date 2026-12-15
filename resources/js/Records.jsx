import { useContext, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, Search, ChevronLeft, ChevronRight } from 'lucide-react'
import { Store, types, Person, Actions, Thumb, Status, money, number, date, Feedback } from './ui'
import { useApi } from './api'

const columns = {
    orders: ['Order', 'Customer', 'Placed', 'Status', 'Items', 'Total'],
    'order-items': ['Product', 'Order', 'Customer', 'Unit price', 'Quantity', 'Subtotal'],
    users: ['Customer', 'Email', 'Orders', 'Joined'],
    categories: ['Category', 'Description', 'Products'],
    products: ['Product', 'Category', 'Price', 'Added'],
}
const hints = {
    orders: 'Customer or order number',
    users: 'Name or email',
    'order-items': 'Product, customer or order',
}

function cells(type, r) {
    const own = '/' + type + '/' + r.id
    const title = (
        <Link className="person" to={own}>
            <Thumb item={r} />
            {r.name || r.product_name}
        </Link>
    )
    switch (type) {
        case 'orders':
            return [
                <Link className="textlink" to={own}>
                    {number(r.id)}
                </Link>,
                <Link to={'/users/' + r.user_id}>
                    <Person user={r.customer} />
                </Link>,
                date(r.created_at),
                <Status value={r.status} />,
                r.items.reduce((n, item) => n + item.quantity, 0),
                <b>{money(r.total)}</b>,
            ]
        case 'order-items':
            return [
                title,
                <Link className="textlink" to={'/orders/' + r.order_id}>
                    {number(r.order_id)}
                </Link>,
                r.customer_name,
                money(r.price),
                r.quantity,
                <b>{money(r.subtotal)}</b>,
            ]
        case 'users':
            return [
                <Link to={own}>
                    <Person user={r} />
                </Link>,
                r.email,
                r.orders_count,
                date(r.created_at),
            ]
        case 'categories':
            return [title, <span className="clip">{r.description || '—'}</span>, r.products_count]
        case 'products':
            return [
                title,
                <Link to={'/categories/' + r.category_id}>{r.category.name}</Link>,
                <b>{money(r.price)}</b>,
                date(r.created_at),
            ]
    }
}

export function RecordsTable({ type, rows, preview = false, nested = false }) {
    if (!rows.length) return <div className="blank">No {types[type][0].toLowerCase()} found.</div>
    return (
        <div className="scroll">
            <table className={[type, preview ? 'summary' : '', nested ? 'nested' : ''].join(' ')}>
                <thead>
                    <tr>
                        {columns[type].map((label) => (
                            <th key={label}>{label}</th>
                        ))}
                        {!preview && <th className="end">Actions</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.id}>
                            {cells(type, row).map((value, index) => (
                                <td key={index} data-label={columns[type][index]}>
                                    {value}
                                </td>
                            ))}
                            {!preview && (
                                <td>
                                    <Actions type={type} row={row} />
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    )
}

export function Collection({ type }) {
    const { version, open } = useContext(Store)
    const [params, setParams] = useSearchParams()
    const search = params.get('search') || ''
    const [input, setInput] = useState(search)
    const [label, singular] = types[type]
    const state = useApi(type + '?' + params.toString(), version)
    const meta = state.data?.meta
    function change(field, value, replace = false) {
        const next = new URLSearchParams(params)
        if (field !== 'page') next.delete('page')
        if (value) next.set(field, value)
        else next.delete(field)
        setParams(next, { replace })
    }
    useEffect(() => {
        setInput(search)
    }, [search])
    useEffect(() => {
        if (input === search) return
        const timer = setTimeout(() => change('search', input, true), 300)
        return () => clearTimeout(timer)
    }, [input, search])
    useEffect(() => {
        if (meta && meta.current_page > meta.last_page) change('page', meta.last_page, true)
    }, [meta])
    return (
        <>
            <div className="heading">
                <h1>{label}</h1>
                <button className="primary" onClick={() => open(type)}>
                    <Plus />
                    New {singular}
                </button>
            </div>
            <section className="panel">
                <div className="toolbar">
                    <label className="search">
                        <Search size={17} />
                        <input
                            type="search"
                            aria-label="Search"
                            maxLength={100}
                            placeholder={hints[type] || 'Search ' + label.toLowerCase()}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                        />
                    </label>
                    {type === 'orders' && (
                        <select
                            aria-label="Filter by status"
                            value={params.get('status') || ''}
                            onChange={(e) => change('status', e.target.value)}
                        >
                            <option value="">All statuses</option>
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="completed">Completed</option>
                        </select>
                    )}
                    {(params.has('category_id') || params.has('user_id') || params.has('order_id')) && (
                        <button onClick={() => setParams({})}>Clear filter</button>
                    )}
                </div>
                {meta ? (
                    <>
                        <RecordsTable type={type} rows={state.data.data} />
                        <div className="pager">
                            <span>
                                {meta.from || 0}–{meta.to || 0} of {meta.total}
                            </span>
                            <button
                                className="icon"
                                aria-label="Previous page"
                                disabled={meta.current_page === 1}
                                onClick={() => change('page', meta.current_page - 1)}
                            >
                                <ChevronLeft />
                            </button>
                            <button
                                className="icon"
                                aria-label="Next page"
                                disabled={meta.current_page === meta.last_page}
                                onClick={() => change('page', meta.current_page + 1)}
                            >
                                <ChevronRight />
                            </button>
                        </div>
                    </>
                ) : (
                    <Feedback state={state} />
                )}
            </section>
        </>
    )
}

export function Detail({ type }) {
    const { id } = useParams()
    const { version, open } = useContext(Store)
    const state = useApi(type + '/' + id, version)
    const r = state.data?.data
    const back = (
        <Link className="textlink back" to={'/' + type}>
            <ArrowLeft />
            {types[type][0]}
        </Link>
    )
    if (!r)
        return (
            <>
                {back}
                <Feedback state={state} />
            </>
        )
    const title = r.name || r.product_name || 'Order ' + number(r.id)
    return (
        <>
            {back}
            <div className="heading">
                <h1>{title}</h1>
                <Actions type={type} row={r} compact />
            </div>
            <section className="panel detail">
                {type === 'orders' && (
                    <>
                        <div className="row wrap">
                            <Link to={'/users/' + r.user_id}>
                                <Person user={r.customer} />
                            </Link>
                            <Status value={r.status} />
                        </div>
                        <p>
                            {r.customer.email} · {date(r.created_at)}
                        </p>
                        <div className="row block">
                            <h2>Order items</h2>
                            <button
                                onClick={() => open('order-items', null, 'form', { order_id: r.id })}
                            >
                                <Plus />
                                Add item
                            </button>
                        </div>
                        <RecordsTable
                            type="order-items"
                            nested
                            rows={r.items.map((item) => ({ ...item, customer_name: r.customer.name }))}
                        />
                        <div className="total">
                            Order total <b>{money(r.total)}</b>
                        </div>
                    </>
                )}
                {type === 'users' && (
                    <>
                        <Person user={r} />
                        <p>
                            {r.email} · Joined {date(r.created_at)}
                        </p>
                        <div className="row block">
                            <h2>Orders ({r.orders_count})</h2>
                            <button onClick={() => open('orders', null, 'form', { user_id: r.id })}>
                                <Plus />
                                New order
                            </button>
                        </div>
                        <RecordsTable
                            type="orders"
                            nested
                            rows={r.orders.map((order) => ({ ...order, customer: r }))}
                        />
                    </>
                )}
                {['categories', 'products'].includes(type) && (
                    <>
                        <Thumb item={r} />
                        {type === 'products' ? (
                            <>
                                <h2>{money(r.price)}</h2>
                                <Link className="textlink" to={'/categories/' + r.category_id}>
                                    {r.category.name}
                                </Link>
                            </>
                        ) : (
                            <Link className="textlink" to={'/products?category_id=' + r.id}>
                                View products ({r.products_count})
                            </Link>
                        )}
                        <p>{r.description || 'No description'}</p>
                    </>
                )}
                {type === 'order-items' && (
                    <>
                        <Thumb item={r} />
                        <h2>
                            {r.quantity} × {money(r.price)} = {money(r.subtotal)}
                        </h2>
                        <Link className="textlink" to={'/orders/' + r.order_id}>
                            Order {number(r.order_id)} · {r.customer_name}
                        </Link>
                        <p>
                            <Link to={'/products/' + r.product_id}>View product</Link>
                        </p>
                    </>
                )}
            </section>
        </>
    )
}
