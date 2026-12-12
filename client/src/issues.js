export const statuses = { open: 'Open', in_progress: 'In progress', resolved: 'Resolved' }
export const actions = {
  open: ['Start work', 'in_progress'],
  in_progress: ['Resolve', 'resolved'],
  resolved: ['Reopen', 'open'],
}
export const priorities = ['low', 'medium', 'high', 'critical']
export const emptyFilters = { status: '', search: '', priority: '', project: '' }

export function queryString(filters) {
  const params = new URLSearchParams()
  for (const key of Object.keys(emptyFilters)) {
    const value = filters[key]?.trim()
    if (value) params.set(key, key === 'search' ? value.slice(0, 100) : value)
  }
  return params.toString()
}

export const limits = { title: 120, project: 80, description: 2000, stepsToReproduce: 3000 }

export function prepareFields(values, original) {
  const errors = {}
  const body = {}
  for (const key of [...Object.keys(limits), 'priority']) {
    const value = values[key]?.trim() ?? ''
    if (!value && key !== 'stepsToReproduce') errors[key] = 'This field is required.'
    else if (key === 'title' && value.length < 3) errors.title = 'Enter at least 3 characters.'
    else if (value.length > limits[key]) errors[key] = 'Maximum ' + limits[key] + ' characters.'
    if (original?.[key] !== value) body[key] = value
  }
  if (!priorities.includes(values.priority)) errors.priority = 'Choose a priority.'
  return { errors, body }
}
