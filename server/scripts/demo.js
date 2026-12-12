import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import Issue from '../src/models/Issue.js'
import { transitionIssue } from '../src/domain/issueLifecycle.js'

// Stable keys keep repeat runs independent of titles and edits.
const examples = [
  ['toc', 'Developer Portal', 'low', 'resolved', 'Highlight the active section in the docs sidebar',
    'The sidebar keeps the first section selected while reading a long guide.', 'Open the installation guide and scroll to Troubleshooting.'],
  ['session', 'Auth Service', 'high', 'in_progress', 'Session expires during active uploads',
    'Long uploads finish successfully but the next request asks the user to sign in again.', 'Start an upload near session expiry and open the activity page when it finishes.'],
  ['focus', 'PatchLog', 'medium', 'open', 'Restore focus after clearing search',
    'Keyboard users lose their place when the clear button disappears.', 'Enter a search term, tab to Clear filters and press Enter.'],
  ['tax', 'Commerce API', 'critical', 'resolved', 'Tax applied twice to split shipments',
    'An order split between two warehouses includes the full order tax on each invoice.', 'Create a two-warehouse order and compare invoice tax with the order summary.'],
  ['tabs', 'Developer Portal', 'low', 'in_progress', 'Remember the selected language in code samples',
    'Examples switch back to JavaScript on each page change.', 'Choose Python on the quickstart page and open the next guide.'],
  ['receipt', 'Commerce API', 'high', 'open', 'Receipt omits the shipping discount',
    'The receipt total includes the discount but the breakdown does not explain it.', 'Apply free shipping and compare the checkout summary with the emailed receipt.'],
  ['logout', 'Auth Service', 'critical', 'in_progress', 'Sign out fails to clear secondary sessions',
    'Signing out from all devices leaves the second browser signed in.', 'Sign in using two browser profiles. Choose Sign out everywhere and reload the second profile.'],
  ['badge', 'PatchLog', 'low', 'resolved', 'Improve contrast of low priority badges',
    'The label is difficult to read on dark surfaces.', 'Enable dark mode and inspect a low priority issue.'],
  ['redirect', 'Auth Service', 'medium', 'open', 'Return users to their original page after sign-in',
    'A link to a specific report opens the home page after sign-in.', 'Open a report while signed out and complete sign-in.'],
  ['copy', 'Developer Portal', 'medium', 'resolved', 'Copy button includes line numbers',
    'Copied snippets include the line numbers shown in the documentation gutter.', 'Copy a multiline example and paste it into a text editor.'],
  ['inventory', 'Commerce API', 'critical', 'open', 'Duplicate orders after a checkout retry',
    'A delayed checkout response can lead to two orders for the same cart. The customer should receive a single order confirmation.', '1. Add an item to a cart.\n2. Submit checkout on a slow connection.\n3. Retry before the first response arrives.\n4. Compare the order numbers.'],
  ['filter', 'PatchLog', 'high', 'in_progress', 'Keep project filters active after editing an issue',
    'Saving an edit resets the project selection and shows unrelated issues.', 'Select a project, edit an issue title and save. Check the selected project.'],
]

const command = process.argv[2]
if (!['seed', 'clean'].includes(command)) throw new Error('Choose seed or clean')
const demoSource = 'patchlog-demo-v1'
const schema = Issue.schema.clone()
schema.add({ demoSource: { type: String, required: true } })
const DemoIssue = mongoose.model('DemoIssue', schema, 'issues')

await mongoose.connect('mongodb://127.0.0.1:27017/patchlog_demo', {
  autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 5000,
})
try {
  let changed = 0
  for (const [key, project, priority, target, title, description, stepsToReproduce] of examples) {
    const _id = createHash('sha256').update(demoSource + '/' + key).digest('hex').slice(0, 24)
    if (command === 'clean') {
      const result = await DemoIssue.deleteOne({ _id, demoSource })
      changed += result.deletedCount
      continue
    }
    if (await DemoIssue.exists({ _id })) continue
    const issue = new DemoIssue({ _id, demoSource, project, priority, title, description, stepsToReproduce })
    if (target !== 'open') issue.set(transitionIssue(issue, 'in_progress'))
    if (target === 'resolved') issue.set(transitionIssue(issue, 'resolved'))
    await issue.save()
    changed++
  }
  console.log(`patchlog_demo: ${command} changed ${changed} records`)
} finally {
  await mongoose.disconnect()
}
