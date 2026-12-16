/**
 * @typedef {'admin' | 'rider'} UserRole
 *
 * @typedef {Object} User
 * @property {string} id
 * @property {string} name
 * @property {string} email
 * @property {string} title
 * @property {UserRole} role
 *
 * @typedef {Object} Order
 * @property {string} id
 * @property {string} store
 * @property {string} storeCategory
 * @property {string} customer
 * @property {string} address
 * @property {number} amount
 * @property {number} items
 * @property {string} status
 * @property {string|null} riderId
 * @property {string} riderName
 * @property {string} eta
 * @property {string} placedAt
 * @property {string} distance
 *
 * @typedef {Object} Rider
 * @property {string} id
 * @property {string} name
 * @property {string} initials
 * @property {string} phone
 * @property {string} vehicle
 * @property {'Online'|'Busy'|'Offline'} status
 * @property {number} currentOrders
 * @property {number} distanceTravelled
 * @property {number} deliveriesToday
 * @property {number} rating
 * @property {number} speed
 * @property {number} remainingDistance
 * @property {number} etaMinutes
 * @property {number} lat
 * @property {number} lng
 * @property {Array<[number, number]>} routeCoords
 * @property {number} routeProgress
 * @property {string[]} assignedOrderIds
 * @property {string} currentRouteLabel
 * @property {number} battery
 * @property {string} onTimeRate
 */

export {};
