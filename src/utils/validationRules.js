import i18n from '@/i18n/index.js'
import { useAppSetting } from '@/utils/AppSetting.js'
const { t } = i18n.global
const triggerEvents = ['input', 'blur']

const lang = localStorage.getItem(useAppSetting.languageKey) || useAppSetting.defaultLanguage
i18n.global.locale = lang

export default {
  common: {
    requiredStringField: {
      required: true,
      // faqat probellardan iborat qiymat ham bo'sh hisoblanadi (QA-42)
      whitespace: true,
      message: t(`rules.requiredField`),
      trigger: [...triggerEvents, 'change']
    },
    // Nom maydonlari: bo'sh / faqat probel emas va HTML teg (< >) yo'q (QA-40)
    requiredNameField: [
      {
        required: true,
        whitespace: true,
        message: t(`rules.requiredField`),
        trigger: [...triggerEvents, 'change']
      },
      {
        validator: (rule, value) => !/[<>]/.test(value ?? '') || new Error(t(`rules.noHtml`)),
        trigger: [...triggerEvents, 'change']
      }
    ],
    requiredDateTimeField: {
      type: 'number',
      required: true,
      trigger: [...triggerEvents, 'change'],
      message: t(`rules.requiredField`)
    },
    requiredSelectImageField: {
      type: 'number',
      required: true,
      trigger: [...triggerEvents, 'change'],
      message: t(`rules.requiredSelectImageField`)
    },
    requiredNumberField: {
      type: 'number',
      required: true,
      trigger: [...triggerEvents, 'change'],
      message: t(`rules.requiredField`)
    },
    requiredMultiSelectField: {
      type: 'array',
      required: true,
      trigger: [...triggerEvents, 'change'],
      message: t(`rules.requiredField`)
    },
    requiredPhotoField: {
      type: 'array',
      required: true,
      trigger: [...triggerEvents, 'change'],
      message: t(`rules.requiredImageField`)
    },
    requiredHoursField: [
      {
        validator: (rule, value) => {
          const regex = /^([01]\d|2[0-3]):([0-5]\d)$/
          if (!value || !regex.test(value)) {
            return new Error(t(`rules.requiredHoursField`))
          }

          return true
        },
        trigger: [...triggerEvents, 'change']
      }
    ],
    requiredPhonesField: [
      {
        validator: (rule, value) => {
          if (!value || value[0].phone.length < 16) {
            return new Error(t(`rules.requiredField`))
          }
          return true
        },
        trigger: [...triggerEvents, 'change']
      }
    ],
    requiredPinField: [
      {
        required: true,
        message: t(`rules.requiredJSHSHIR`),
        trigger: [...triggerEvents, 'change']
      },
      {
        min: 17,
        message: t(`rules.requiredMinLength`, { n: 14 }),
        trigger: [...triggerEvents, 'change']
      }
    ]
  },
  rulesNames: {
    requiredStringField: 'requiredStringField',
    requiredDateTimeField: 'requiredDateTimeField',
    requiredNumberField: 'requiredNumberField',
    requiredMultiSelectField: 'requiredMultiSelectField',
    requiredPhonesField: 'requiredPhonesField',
    requiredPhotoField: 'requiredPhotoField',
    requiredPinField: 'requiredPinField',
    requiredHoursField: 'requiredHoursField',
    requiredSelectImageField: 'requiredSelectImageField'
  },
  login: {
    phone: [
      {
        required: true,
        message: t(`rules.phone`),
        trigger: triggerEvents
      },
      {
        min: 15,
        message: t(`rules.requiredMinLength`, { n: 15 }),
        trigger: triggerEvents
      },
      {
        max: 15,
        message: t(`rules.requiredMaxLength`, { n: 15 }),
        trigger: triggerEvents
      }
    ],
    password: [
      {
        required: true,
        message: t(`rules.password`),
        trigger: triggerEvents
      },
      {
        min: 8,
        message: t(`rules.requiredMinLength`, { n: 8 }),
        trigger: triggerEvents
      },
      {
        max: 32,
        message: t(`rules.requiredMaxLength`, { n: 32 }),
        trigger: triggerEvents
      }
    ]
  },
  register: {
    first_name: [
      {
        required: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        min: 3,
        message: t(`rules.requiredMinLength`, { n: 3 }),
        trigger: triggerEvents
      },
      {
        max: 20,
        message: t(`rules.requiredMaxLength`, { n: 20 }),
        trigger: triggerEvents
      }
    ],
    last_name: [
      {
        required: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        min: 3,
        message: t(`rules.requiredMinLength`, { n: 3 }),
        trigger: triggerEvents
      },
      {
        max: 20,
        message: t(`rules.requiredMaxLength`, { n: 20 }),
        trigger: triggerEvents
      }
    ],
    middle_name: [
      {
        required: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        min: 3,
        message: t(`rules.requiredMinLength`, { n: 3 }),
        trigger: triggerEvents
      },
      {
        max: 20,
        message: t(`rules.requiredMaxLength`, { n: 20 }),
        trigger: triggerEvents
      }
    ],
    phone: [
      {
        required: true,
        message: t(`rules.phone`),
        trigger: triggerEvents
      },
      {
        min: 15,
        message: t(`rules.requiredMinLength`, { n: 15 }),
        trigger: triggerEvents
      },
      {
        max: 15,
        message: t(`rules.requiredMaxLength`, { n: 15 }),
        trigger: triggerEvents
      }
    ],
    pin: [
      {
        required: true,
        message: t(`rules.requiredJSHSHIR`),
        trigger: triggerEvents
      },
      {
        min: 17,
        message: t(`rules.requiredMinLength`, { n: 14 }),
        trigger: triggerEvents
      }
    ],
    password: [
      {
        required: true,
        message: t(`rules.password`),
        trigger: triggerEvents
      },
      {
        min: 8,
        message: t(`rules.requiredMinLength`, { n: 8 }),
        trigger: triggerEvents
      },
      {
        max: 16,
        message: t(`rules.requiredMaxLength`, { n: 16 }),
        trigger: triggerEvents
      }
    ]
  },
  verificationEmail: {
    otp: [
      {
        required: true,
        message: t(`rules.phone`),
        trigger: triggerEvents
      },
      {
        min: 6,
        message: t(`rules.requiredMinLength`, { n: 6 }),
        trigger: triggerEvents
      },
      {
        max: 6,
        message: t(`rules.requiredMaxLength`, { n: 6 }),
        trigger: triggerEvents
      }
    ],
    password: [
      {
        required: true,
        message: t(`rules.password`),
        trigger: triggerEvents
      },
      {
        min: 8,
        message: t(`rules.requiredMinLength`, { n: 8 }),
        trigger: triggerEvents
      },
      {
        max: 16,
        message: t(`rules.requiredMaxLength`, { n: 16 }),
        trigger: triggerEvents
      }
    ]
  },
  twoFactor: {
    code: [
      {
        required: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        min: 6,
        message: t(`rules.requiredMinLength`, { n: 6 }),
        trigger: triggerEvents
      },
      {
        max: 6,
        message: t(`rules.requiredMaxLength`, { n: 6 }),
        trigger: triggerEvents
      }
    ]
  },
  resetPassword: {
    code: [
      {
        key: 'code',
        required: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        key: 'code',
        min: 6,
        message: t(`rules.requiredMinLength`, { n: 6 }),
        trigger: triggerEvents
      },
      {
        key: 'code',
        max: 6,
        message: t(`rules.requiredMaxLength`, { n: 6 }),
        trigger: triggerEvents
      }
    ],
    password: [
      {
        key: 'password',
        required: true,
        message: t(`rules.password`),
        trigger: triggerEvents
      },
      {
        key: 'password',
        min: 8,
        message: t(`rules.requiredMinLength`, { n: 8 }),
        trigger: triggerEvents
      },
      {
        key: 'password',
        max: 32,
        message: t(`rules.requiredMaxLength`, { n: 32 }),
        trigger: triggerEvents
      }
    ],
    confirmPassword: [
      {
        key: 'password',
        required: true,
        message: t(`rules.password`),
        trigger: triggerEvents
      }
    ]
  },
  userPermission: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  languageAdminPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_ru: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_en: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  universityAdmin: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_ru: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    education: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  specialityAdmin: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_ru: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  confirmation: {
    pin: {
      required: true,
      message: t(`rules.requiredWorker`),
      trigger: triggerEvents
    },
    kind: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    position: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  userRole: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
    // permissions validatsiyasi OLIB TASHLANDI — rolni permissionsiz saqlash
    // mumkin (tahrirlashda barcha permissionlarni olib tashlab saqlash uchun).
  },
  userForm: {
    role_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  regionPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    country_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  districtPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  profilePage: {
    first_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    last_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    middle_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    password: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  positionPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_ru: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    classification_index: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    classification_code: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  organizationPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    full_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    level: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  departmentPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    level: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  departmentPositionPage: {
    position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    group: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rank: {
      type: 'string',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rate: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    salary: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    experience: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    education: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  relativePage: {
    last_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    first_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    birthday: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    relative: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  relativePageV2: {
    relative: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    pin: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  disabilityForm: {
    number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    level: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  personalForm: {
    last_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_experience: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    first_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    middle_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    country_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    birthday: {
      validator: (rule, value) => {
        const isValidDate = (text) => {
          const date = new Date(text)
          return date instanceof Date && !isNaN(date.getTime())
        }
        if (value === null) {
          return new Error(t(`rules.requiredField`))
        } else if (!isValidDate(value)) {
          return new Error(t(`rules.unExpectedFormat`))
        }
        return true
      },
      trigger: triggerEvents
    },
    address: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    nationality_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    sex: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    pin: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    inn: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    passport_address: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    serial_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    from_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    marital_status: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    phones: [
      {
        validator: (rule, value) => {
          if (!value || value[0].phone.length < 16) {
            return new Error(t(`rules.requiredField`))
          }
          return true
        },
        trigger: 'blur'
      }
    ]
  },
  workerProfileForm: {
    last_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    first_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    middle_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    country_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    birthday: {
      validator: (rule, value) => {
        const isValidDate = (text) => {
          const date = new Date(text)
          return date instanceof Date && !isNaN(date.getTime())
        }
        if (value === null) {
          return new Error(t(`rules.requiredField`))
        } else if (!isValidDate(value)) {
          return new Error(t(`rules.unExpectedFormat`))
        }
        return true
      },
      trigger: triggerEvents
    },
    address: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    nationality_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    sex: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    education: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    pin: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    inn: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    passport_address: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    marital_status: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  schedulePage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    name_ru: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  holidayPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    holiday_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  holidayGreetingPage: {
    name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    text: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    holiday_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  holidayGreetingOverride: {
    client_key: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    text: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  workdayPage: {
    schedule_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    end_time: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    start_time: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    day_of_week: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  contractFrom: {
    pin: {
      required: true,
      message: t(`rules.requiredWorker`),
      trigger: triggerEvents
    },
    number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    contract_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    temporary_worker_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    competition_decision_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    competition_decision_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_day: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    week_days: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    start_time: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    end_time: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    manual_department_name: {
      required: true,
      whitespace: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    manual_position_name: {
      required: true,
      whitespace: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_position_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rate: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    post_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    salary: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    director_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    schedule_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    position_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  adContractFrom: {
    // 14 — FXSH bekor qilish kelishuvi (maydonlar faqat shu turda ko'rinadi).
    civil_contract_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    civil_contract_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    cancel_reason: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    civil_contract_kind: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    hr_worker_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    contract_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    contract_to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    post_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    salary: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    director_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    finance_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    confirmations: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    schedule_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    position_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rate: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  commandFrom: {
    command_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    // 5-turda PINFL'dan tanlangan rahbar qiymati — 'w<xodim id>' (satr).
    director_id: {
      validator: (_r, v) => (typeof v === 'number' && v > 0) || (typeof v === 'string' && /^w\d+$/.test(v)),
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    finance_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    command_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },

    workers: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    cancel_command_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: [...triggerEvents, 'change']
    },
    worker: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    confirmations: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_32: {
    contract_to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'pension_count.year': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'pension_count.count': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'compensation.period1': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'compensation.period2': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'compensation.rest_day': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.period1': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.period2': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.all_day': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.used_day': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.rest_day': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    'salary_withholding.month': {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
    // reason:{
    //     required: true,
    //     message: t(`rules.requiredField`),
    //     trigger: triggerEvents
    // },
    // warning_date:{
    //     type:'number',
    //     required: true,
    //     message: t(`rules.requiredField`),
    //     trigger: triggerEvents
    // },
    // warning_number:{
    //     required: true,
    //     message: t(`rules.requiredField`),
    //     trigger: triggerEvents
    // },
  },
  form_44: {
    new_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rest_day: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    reason: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_43: {
    new_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_day: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    reason: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_45: {
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_day: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_48: {
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_day: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    all_day: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    reason: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_49: {
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    work_day: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    reason: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  // 62 — Xizmat safari.
  form_62: {
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reason: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    // Tur bo'yicha ko'ringan maydonlargina tekshiriladi: temir yo'l korxonasi + bo'lim yoki boshqa korxona.
    work_place_id: { key: 'work_place_id', type: 'array', required: true, message: t(`rules.requiredField`), trigger: 'change' },
    department_id: { key: 'department_id', type: 'array', required: true, message: t(`rules.requiredField`), trigger: 'change' },
    to_organization: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 56 — Ishlanmaydigan kunlarda ishga jalb etish.
  form_56: {
    work_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    start_time: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    end_time: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reason: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    responsible: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 57 — Ish vaqtidan tashqari (rest_* shartli — onSubmit'da tekshiriladi).
  form_57: {
    work_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    start_time: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    end_time: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reason: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    responsible: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 58 — Vaqtincha ishdan chetlashtirish.
  // 8 — Ishga tiklash (sud qarori).
  form_8: {
    worker_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    department_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    position_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    court_name: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    court_decision_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 5 — Lavozimga kirishganlik.
  form_5: {
    worker_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    department_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    position_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    contract_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    superior_position: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    superior_order_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    superior_order_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  form_58: {
    suspension_reason: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    act_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    responsible: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 59 — Bir oylik harbiy yig'inga yuborish.
  form_59: {
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    military_office: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 60 — Harbiy yig'inga yuborish.
  form_60: {
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    military_office: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 76–78 — Kasbga qayta tayyorlash va malaka oshirish (ko'rinmagan maydon tekshirilmaydi).
  form_76: {
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    training_center: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    training_course: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    profession: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    acting_worker_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    telegram_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 79 — Murabbiylik.
  form_79: {
    mentor_worker_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    mentor_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    mentor_percent: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 82 — Qo'shimcha dam olish kuni (MK 399).
  form_82: {
    day_off_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    base: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 86 — Sudda ishtirok etish (MK 282).
  form_86: {
    court_name: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    court_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    court_time: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_number: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    head_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  // 87 — Amaliy yordam ko'rsatish.
  form_87: {
    target_organization_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    recipient_name: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    basis_document: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    reference_number: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    supervisor_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  // 88 — Tungi smena: umumiy maydonlar va xodim qatori.
  form_88: {
    hr_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    head_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    supervisor_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  form_88_row: {
    start_time: { required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    end_time: { required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  // 89 — Ta'tilning foydalanilmay qolgan qismi.
  form_89: {
    vacation_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    reason: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    leftover_total: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    all_day: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    work_day: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    period_from: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    period_to: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    reference_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    reference_number: { required: true, whitespace: true, message: t(`rules.requiredField`), trigger: triggerEvents }
  },
  // 80 — FXSH bekor qilish.
  form_80: {
    civil_contract_number: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    civil_contract_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    civil_contract_kind: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    civil_cancel_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    hr_worker_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  // 26 — shtati bilan boshqa korxonaga o'tkazish.
  form_26: {
    target_organization_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    reason: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] },
    transfer_date: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    hr_worker_position_id: { type: 'number', required: true, message: t(`rules.requiredField`), trigger: [...triggerEvents, 'change'] }
  },
  // 75 — Buyruqni bekor qilish.
  form_90: {
    title: {
      required: true,
      validator: (_r, v) => String(v ?? '').trim().length >= 3,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    body: {
      required: true,
      validator: (_r, v) => String(v ?? '').trim().length > 0,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  form_75: {
    cancel_reason: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: [...triggerEvents, 'change']
    },
    base_reason: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: [...triggerEvents, 'change']
    }
  },
  // F.I.Sh o'zgartirish (74) — barcha maydon majburiy.
  form_74: {
    new_last_name: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    new_first_name: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    new_middle_name: { required: true, message: t(`rules.requiredField`), trigger: triggerEvents },
    change_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    passport_authority: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    passport_serial: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    passport_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    certificate_serial: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    certificate_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  languagePage: {
    language_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  languageCertificatePage: {
    language_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    certificate_type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  universityPage: {
    university_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    speciality_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  topicPage: {
    // `<`/`>` taqiqlangan — server ham rad etadi (QA-40).
    name: [
      {
        required: true,
        whitespace: true,
        message: t(`rules.requiredField`),
        trigger: triggerEvents
      },
      {
        validator: (rule, value) => !/[<>]/.test(value ?? '') || new Error(t(`rules.noHtml`)),
        trigger: triggerEvents
      }
    ],
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    organizations: {
      type: 'array',
      required: true,
      min: 1,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    // Umumiy savollar soni: 10 dan 100 gacha, hamma tilda bir xil.
    tests_count: {
      type: 'integer',
      required: true,
      min: 10,
      max: 100,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    // Urinishlar soni: 1 dan 10 gacha.
    chances: {
      type: 'integer',
      required: true,
      min: 1,
      max: 10,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    // Lavozim/xodim maydoni faqat «Kimlarga» 2 yoki 3 bo'lganda ko'rinadi.
    whom_ids: {
      type: 'array',
      required: true,
      min: 1,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  topicFilePage: {
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    filesField: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  oldCareerPage: {
    from_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    post_name: {
      required: true,
      whitespace: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  partyPage: {
    from_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    party: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  militaryPage: {
    status: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  academicTitlePage: {
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  applicationPage: {
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    rate: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    period_from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    period_to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    application_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    worker_position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    education_type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    univer_number: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    contract_to_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    temporarily_absent: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    univer_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    department_position_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    from_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    reason: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  applicationForm: {
    last_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    first_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    middle_name: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    country_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    temporarily_absent: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_region_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    current_city_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    birthday: {
      validator: (rule, value) => {
        const isValidDate = (text) => {
          const date = new Date(text)
          return date instanceof Date && !isNaN(date.getTime())
        }
        if (value === null) {
          return new Error(t(`rules.requiredField`))
        } else if (!isValidDate(value)) {
          return new Error(t(`rules.unExpectedFormat`))
        }
        return true
      },
      trigger: triggerEvents
    },
    address: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    nationality_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    pin: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    inn: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    marital_status: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    phones: [
      {
        validator: (rule, value) => {
          if (!value || value[0].phone.length < 16) {
            return new Error(t(`rules.requiredField`))
          }
          return true
        },
        trigger: 'blur'
      }
    ]
  },
  medFrom: {
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    worker_id: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    from: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    to: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    status: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    pin: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  documentArchive: {
    visibility_type: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    title: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    fakeFile: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    document_date: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    type: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  vacationSchedule: {
    worker: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    month: {
      type: 'number',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  },
  roleForm: {
    organization_id: {
      type: 'array',
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    },
    role: {
      required: true,
      message: t(`rules.requiredField`),
      trigger: triggerEvents
    }
  }
}
