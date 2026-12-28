import * as users from '../users.js'

export default [
  {
    path: 'users/me',
    method: 'GET',
    handler: users.me,
    public: false,
  },
]
