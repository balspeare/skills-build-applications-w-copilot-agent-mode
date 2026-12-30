import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && mongoose.Types.ObjectId.isValid(value);
}

function recordInput(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError('Invalid request body', 400);
  }
  return input as Record<string, unknown>;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = recordInput(input);
  const { userId, teamId, type, minutes } = body;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw httpError('A valid userId and teamId are required', 400);
  }
  if (typeof type !== 'string' || !type.trim()) {
    throw httpError('Activity type is required', 400);
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw httpError('Minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user || !team) {
    throw httpError('User or team does not exist', 404);
  }

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = recordInput(input);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mascot = typeof body.mascot === 'string' ? body.mascot.trim() : '';
  if (!name) {
    throw httpError('Team name is required', 400);
  }
  if (!mascot) {
    throw httpError('Team mascot is required', 400);
  }

  const submittedMembers = Array.isArray(body.members) ? body.members : [];
  if (submittedMembers.some((id) => !isObjectId(id))) {
    throw httpError('Team members must contain valid user IDs', 400);
  }
  const memberIds = [...new Set(submittedMembers as string[])];
  if (memberIds.length) {
    const members = await User.find({ _id: { $in: memberIds } }).select('_id');
    if (members.length !== memberIds.length) {
      throw httpError('One or more team members do not exist', 404);
    }
  }

  const team = await Team.create({ name, mascot, members: memberIds });
  if (memberIds.length) {
    await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  }
  return team;
}

export async function getLeaderboard() {
  const rows = await Activity.aggregate([
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);
  const teams = await Team.find({ _id: { $in: rows.map((row) => row._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));
  return rows.map((row, index) => ({
    teamName: teamNames.get(row._id.toString()) ?? 'Unknown team',
    totalPoints: row.totalPoints,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: decodeURIComponent(userEmail) });
  if (!user) {
    throw httpError('User not found', 404);
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const activityCounts = new Map<string, number>();
  for (const activity of recentActivities) {
    activityCounts.set(activity.type, (activityCounts.get(activity.type) ?? 0) + 1);
  }
  const recentFocus = [...activityCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const focus = user.fitnessGoal || recentFocus;

  const matching = await Workout.find({ focus }).lean();
  const other = await Workout.find({ focus: { $ne: focus } }).lean();
  const workouts = [...matching, ...other].map((workout) => ({
    ...workout,
    reason: recentActivities.length
      ? `Matched your recent ${recentFocus ?? user.fitnessGoal} activity and ${focus} goal`
      : `Matched your ${focus} fitness goal`,
  }));
  return workouts;
}

export { User };
