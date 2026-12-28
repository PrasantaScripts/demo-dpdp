// Data-item catalogue for the consent screen and notice editors.
//
// This is the single source for the PII universe: the server's closed set in
// server/src/constants/pii.js is generated from PII_CATALOGUE below and must
// stay identical to it (consent_screen_flow.md §3.8). Every item here is
// accepted on a Purpose, a screen block, and a vendor record.

export const PII_CATALOGUE = Object.freeze([
  {
    group: 'Identity',
    items: ['Name', 'FirstName', 'LastName', 'MiddleName', 'DateOfBirth', 'Age',
      'Gender', 'Nationality', 'MaritalStatus', 'Photograph', 'Signature',
      'Salutation', 'PlaceOfBirth', 'MotherTongue']
  },
  {
    group: 'Contact',
    items: ['EmailAddress', 'AlternateEmail', 'PhoneNumber', 'AlternatePhone',
      'PostalAddress', 'BillingAddress', 'ShippingAddress', 'City', 'State',
      'PostalCode', 'Country', 'Landmark', 'FaxNumber']
  },
  {
    group: 'Government ID',
    items: ['AadhaarNumber', 'PANNumber', 'PassportNumber', 'VoterIDNumber',
      'DrivingLicenceNumber', 'RationCardNumber', 'UniversalAccountNumber',
      'ESICNumber', 'GSTIN', 'TANNumber']
  },
  {
    group: 'Financial',
    items: ['BankAccountNumber', 'IFSCCode', 'UPIID', 'PaymentCardInfo',
      'CardLastFourDigits', 'CardExpiry', 'CardholderName', 'TransactionHistory',
      'CreditScore', 'IncomeRange', 'SalaryDetails', 'TaxDetails', 'LoanDetails',
      'InsurancePolicyNumber']
  },
  {
    group: 'Device & technical',
    items: ['DeviceIdentifier', 'DeviceInfo', 'IPAddress', 'MACAddress',
      'IMEINumber', 'AdvertisingID', 'BrowserFingerprint', 'UserAgent',
      'OperatingSystem', 'ScreenResolution', 'CookieID', 'SessionID',
      'PushToken', 'NetworkCarrier']
  },
  {
    group: 'Location',
    items: ['GeoLocation', 'GPSCoordinates', 'ApproximateLocation',
      'LocationHistory', 'WiFiSSID', 'CellTowerID', 'TimeZone']
  },
  {
    group: 'Behavioural',
    items: ['BehavioralData', 'BrowsingHistory', 'SearchQueries', 'ClickStream',
      'PurchaseHistory', 'WishlistItems', 'CartContents', 'ProductViews',
      'TimeOnPage', 'ReferralSource', 'CampaignID', 'AbandonedCart']
  },
  {
    group: 'Account & authentication',
    items: ['Username', 'Password', 'PasswordHash', 'SecurityQuestion',
      'SecurityAnswer', 'OneTimePassword', 'TwoFactorSecret', 'RecoveryEmail',
      'LastLoginTime', 'LoginIPHistory', 'AccountCreationDate']
  },
  {
    group: 'Sensitive',
    items: ['HealthRecords', 'MedicalHistory', 'Prescriptions', 'BloodGroup',
      'DisabilityStatus', 'BiometricData', 'Fingerprint', 'FaceScan', 'IrisScan',
      'VoicePrint', 'GeneticData', 'SexualOrientation', 'ReligiousBelief',
      'CasteCategory', 'PoliticalOpinion', 'TradeUnionMembership', 'CriminalRecord']
  },
  {
    group: 'Employment & education',
    items: ['EmployerName', 'JobTitle', 'EmployeeID', 'WorkEmail', 'WorkPhone',
      'EmploymentHistory', 'EducationalQualification', 'InstitutionName',
      'StudentID', 'AcademicRecords']
  },
  {
    group: 'Family & children',
    items: ['ChildName', 'ChildDateOfBirth', 'GuardianName', 'GuardianConsent',
      'FamilyMembers', 'EmergencyContact']
  },
  {
    group: 'Communications',
    items: ['CallRecords', 'SMSLogs', 'ChatTranscripts', 'EmailContent',
      'SupportTickets', 'FeedbackComments', 'ReviewsPosted', 'VoiceRecordings']
  },
  // Identifiers an application's own systems assign to a person, found by the
  // analysis graph (2026-11-13). Last, so pii_static keeps its id order
  // (migration 019 appends them).
  {
    group: 'Identifiers',
    items: ['UserID', 'CustomerID', 'BookingNumber', 'GuestID',
      'DoctorRegistrationNumber']
  }
]);

export const ALL_PII = Object.freeze(PII_CATALOGUE.flatMap((g) => g.items));

// Kept as a name so existing imports read clearly: the server accepts the whole
// catalogue now, so these are the same list.
export const SERVER_PII = ALL_PII;
