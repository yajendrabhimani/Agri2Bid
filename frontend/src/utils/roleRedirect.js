// src/utils/roleRedirect.js

export const getDashboardPath = (role) => {
  switch (role) {
    case 'farmer':
      return '/farmer/dashboard'

    case 'buyer':
      return '/buyer/dashboard'

    case 'admin':
        return '/admin/dashboard'

    default:
      return '/'
  }
}