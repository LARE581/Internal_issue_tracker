import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { ROLES } from '../src/constants/roles.js';
import { Issue } from '../src/models/Issue.js';
import { User } from '../src/models/User.js';

const TEST_DB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/internal_issue_tracker_test';

describe('Internal Issue Tracking System API', () => {
  let adminToken;
  let employeeAToken;
  let employeeBToken;
  let employeeAId;

  before(async () => {
    await connectDB(TEST_DB_URI);
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Issue.deleteMany({})]);

    // Seed an ADMIN directly in DB
    await User.create({
      name: 'Admin User',
      email: 'admin@test.com',
      password: 'Password123!',
      role: ROLES.ADMIN,
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.com', password: 'Password123!' });
    adminToken = adminLogin.body.token;

    const regA = await request(app).post('/api/auth/register').send({
      name: 'Alice Employee',
      email: 'alice@test.com',
      password: 'Password123!',
    });
    employeeAToken = regA.body.token;
    employeeAId = regA.body.user.id;

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Employee',
      email: 'bob@test.com',
      password: 'Password123!',
    });
    employeeBToken = regB.body.token;
  });

  it('reports healthy database connection', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.database, 'connected');
  });

  it('prevents self-registration as ADMIN and duplicate emails', async () => {
    const adminAttempt = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fake@test.com',
      password: 'Password123!',
      role: 'ADMIN',
    });
    assert.equal(adminAttempt.status, 403);

    const dupAttempt = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@test.com',
      password: 'Password123!',
    });
    assert.equal(dupAttempt.status, 409);
  });

  it('protects all issue endpoints with JWT', async () => {
    const resGet = await request(app).get('/api/issues');
    assert.equal(resGet.status, 401);

    const resPost = await request(app)
      .post('/api/issues')
      .set('Authorization', 'Bearer invalid.jwt.token')
      .send({ title: 'VPN broken', description: 'Cannot connect to VPN' });
    assert.equal(resPost.status, 401);
  });

  it('enforces role-based access control for issue creation and visibility', async () => {
    // ADMIN cannot create issues
    const adminCreate = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: 'Admin issue', description: 'Should be rejected' });
    assert.equal(adminCreate.status, 403);

    // Employee A creates issue (trying to spoof status=RESOLVED must be ignored)
    const createA = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${employeeAToken}`)
      .send({
        title: 'Laptop battery draining fast',
        description: 'Battery drops from 100% to 10% in 30 minutes.',
        category: 'IT_SUPPORT',
        priority: 'HIGH',
        status: 'RESOLVED',
      });
    assert.equal(createA.status, 201);
    assert.equal(createA.body.issue.status, 'OPEN');
    assert.equal(createA.body.issue.createdBy.id, employeeAId);

    // Employee B creates issue
    const createB = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${employeeBToken}`)
      .send({
        title: 'AC not cooling in Room 4B',
        description: 'Meeting room temperature is very high.',
        category: 'FACILITIES',
      });
    assert.equal(createB.status, 201);

    // Employee A sees only their own issue
    const listA = await request(app)
      .get('/api/issues')
      .set('Authorization', `Bearer ${employeeAToken}`);
    assert.equal(listA.status, 200);
    assert.equal(listA.body.count, 1);
    assert.equal(listA.body.issues[0].title, 'Laptop battery draining fast');

    // Employee A cannot view Employee B's issue by ID
    const forbiddenDetail = await request(app)
      .get(`/api/issues/${createB.body.issue.id}`)
      .set('Authorization', `Bearer ${employeeAToken}`);
    assert.equal(forbiddenDetail.status, 403);

    // ADMIN sees all issues
    const listAdmin = await request(app)
      .get('/api/issues')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listAdmin.status, 200);
    assert.equal(listAdmin.body.count, 2);
  });

  it('enforces strict OPEN -> IN_PROGRESS -> RESOLVED lifecycle and ADMIN-only updates', async () => {
    const created = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${employeeAToken}`)
      .send({
        title: 'GitHub access needed',
        description: 'Need write permission to internal repo.',
        category: 'ACCESS',
      });
    const issueId = created.body.issue.id;

    // EMPLOYEE cannot update issue status
    const empUpdate = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${employeeAToken}`)
      .send({ status: 'IN_PROGRESS' });
    assert.equal(empUpdate.status, 403);

    // ADMIN cannot skip OPEN -> RESOLVED
    const skipRes = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });
    assert.equal(skipRes.status, 400);

    // ADMIN cannot stay OPEN -> OPEN
    const sameRes = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'OPEN' });
    assert.equal(sameRes.status, 400);

    // Valid: OPEN -> IN_PROGRESS
    const toInProgress = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'IN_PROGRESS' });
    assert.equal(toInProgress.status, 200);
    assert.equal(toInProgress.body.issue.status, 'IN_PROGRESS');
    assert.equal(toInProgress.body.issue.statusHistory.length, 2);

    // Invalid: revert IN_PROGRESS -> OPEN
    const revertOpen = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'OPEN' });
    assert.equal(revertOpen.status, 400);

    // Valid: IN_PROGRESS -> RESOLVED
    const toResolved = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'RESOLVED' });
    assert.equal(toResolved.status, 200);
    assert.equal(toResolved.body.issue.status, 'RESOLVED');
    assert.equal(toResolved.body.issue.statusHistory.length, 3);

    // Invalid: revert RESOLVED -> IN_PROGRESS or OPEN
    const revertInProgress = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'IN_PROGRESS' });
    assert.equal(revertInProgress.status, 400);

    const revertToOpen = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'OPEN' });
    assert.equal(revertToOpen.status, 400);

    // Verify real DB state matches
    const dbIssue = await Issue.findById(issueId);
    assert.equal(dbIssue.status, 'RESOLVED');
    assert.equal(dbIssue.statusHistory.length, 3);
  });
});
