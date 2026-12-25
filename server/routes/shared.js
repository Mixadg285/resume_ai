import express from 'express'
import { z } from 'zod'
import { HttpError } from '../errors.js'

const Answers = z.record(z.string().max(200), z.string().max(1000)).refine((answers) => Object.keys(answers).length <= 200)

const json = express.json({ limit: '300kb' })

/** Middleware that replaces req.body with JSON checked against a schema. */
export const body = (schema, message = 'The request was not valid.') => [
  json,
  (req, res, next) => {
    const { success, data } = schema.safeParse(req.body)
    if (!success) throw new HttpError(400, message)
    req.body = data
    next()
  },
]

/** What a user wrote in the blanks of a resume, by the blank's position. */
export const answersBody = body(Answers, 'Those answers were not valid.')

/** For router.param: IDs that aren't UUIDs can't exist, and Postgres would reject them. */
export const checkId = (notFound) => (req, res, next, id) => {
  if (!z.uuid().safeParse(id).success) throw notFound()
  next()
}
