import { Router } from 'express'
import mongoose from 'mongoose'
import { createIssue, deleteIssue, getIssue, listIssues, updateIssue } from '../controllers/issueController.js'

const router = Router()
router.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return next(Object.assign(new Error('Invalid issue ID'), { code: 'INVALID_ISSUE_ID' }))
  }
  next()
})
router.route('/').get(listIssues).post(createIssue)
router.route('/:id').get(getIssue).patch(updateIssue).delete(deleteIssue)

export default router
