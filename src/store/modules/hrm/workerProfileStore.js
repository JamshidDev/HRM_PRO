import { defineStore } from 'pinia'
import Utils from '@/utils/Utils.js'
import { useComponentStore } from '@/store/modules/index.js'
import { v4 as uuidv4 } from 'uuid'

export const useWorkerProfileStore = defineStore('workerProfileStore', {
  state: () => ({
    list: [],
    loading: false,
    saveLoading: false,
    deleteLoading: false,
    visible: false,
    visibleType: true,
    elementId: null,
    positionVisible: false,
    commandVisible: false,
    totalItems: 0,
    payload: {
      first_name: null,
      last_name: null,
      middle_name: null,
      birthday: null,
      country_id: null,
      region_id: null,
      city_id: null,
      current_region_id: null,
      current_city_id: null,
      nationality_id: null,
      sex: null,
      address: null,
      inn: null,
      phones: [],
      marital_status: null,
      work_experience: null,
      experience_date: null,
      education: null,
      table_number: null,
      company_funded_education: false
    },
    params: {
      page: 1,
      per_page: 15,
      search: null
    },
    // Tartib Figma "Status Toggle" (node 2584:199893) bo'yicha:
    // Shaxsiy → Ish faoliyati → Ma'lumot va malaka → Qarindoshlar → Qo'shimcha
    tabs: [
      {
        name: 'workerProfile.tabs.personal',
        key: 'personal',
        id: 1
      },
      {
        name: 'workerProfile.tabs.career',
        key: 'career',
        id: 2
      },
      {
        name: 'workerProfile.tabs.education',
        key: 'education',
        id: 3
      },
      {
        name: 'workerProfile.tabs.relative',
        key: 'relative',
        id: 4
      },
      {
        name: 'workerProfile.tabs.others',
        key: 'others',
        id: 5
      },
      {
        name: 'workerProfile.tabs.documents',
        key: 'documents',
        id: 6
      }
    ],
    // «Hujjatlar» tabi — tasdiqlangan hujjatlar (barcha korxonalar).
    docs: {
      kind: 'commands',
      page: 1,
      perPage: 15,
      list: [],
      total: 0,
      counts: {},
      loading: false
    },
    activeTab: 1,
    data: null,

    districts: [],
    districtLoading: false,
    currentDistricts: [],
    currentDistrictLoading: false,

    mainImgId: null,
    photos: [],

    workerId: null,
    passportLoading: false,
    passportList: [],

    foreignPassportLoading: false,
    foreignPassportList: [],

    positionList: [],
    previewLoading: false,
    workerPreview: false,
    rolesList: [],
    rolePayload: {
      organization_id: [],
      role: null
    },
    roleVisible: false,
    roleWorkerPositionId: null,
    // «Foydalanuvchilar» dan ochilganda — xodim uuid (band bo'lim tekshiruvida o'zini chiqarish).
    roleSelfWorkerUuid: null,
    structureCheck: [],
    roleLoading: false,

    userRoleParams: {
      page: 1,
      per_page: 15,
      search: null,
      organizations: [],
      // Bo'lim id'lari — backend ichki bo'limlarni ham qamraydi.
      departments: [],
      role: null,
      // null = hammasi; 'with' | 'without' — hisob holati bo'yicha filtr.
      account: null
    },
    createUserVisible: false,
    createUserLoading: false,
    // Hisobi yo'q xodimga hisob ochish — `worker_uuid` ro'yxatdagi worker.uuid.
    createUserPayload: {
      worker_uuid: null,
      phone: null,
      password: null
    },
    createUserWorker: null,
    userRoleList: [],
    userRoleLoading: false,
    userRoleTotal: 0,
    passwordVisible: false,
    passwordLoading: false,
    passwordPayload: {
      uuid: null,
      password: null
    },

    structureCheckV2: [],
    departmentCheckV2: [],
    structureCheck2: [],
    isExistAccount: false,
    // Joriy JSHSHIR (backend maskasi bilan) — tahrirda placeholder.
    pinMasked: null,
    anotherProfile: null,

    workerDisabilityList: [],
    workerDisabilityLoading: false,
    workerDisabilityVisible: false,
    workerDisabilityVisibleType: true,
    workerDisabilityElementId: null,
    workerDisabilitySaveLoading: false,
    workerDisabilityDeleteLoading: false,
    workerDisabilityPayload: {
      number: null,
      from: null,
      to: null,
      comment: null,
      level: 1,
      is_lifelong: false
    }
  }),
  actions: {
    _documents() {
      this.docs.loading = true
      $ApiService.workerService
        ._documents({
          id: this.elementId,
          params: { kind: this.docs.kind, page: this.docs.page, per_page: this.docs.perPage }
        })
        .then((res) => {
          const d = res.data.data
          this.docs.list = d.data ?? []
          this.docs.total = d.total ?? 0
          this.docs.counts = d.counts ?? {}
        })
        .finally(() => {
          this.docs.loading = false
        })
    },
    _index() {
      const componentStore = useComponentStore()
      this.loading = true
      $ApiService.workerService
        ._show({ id: this.elementId })
        .then((res) => {
          try {
            this.data = res.data.data
            this.workerId = this.data?.id
            this.isExistAccount = Boolean(this.data.profile)
            this.anotherProfile = this.data.another_profile
            this.payload.last_name = this.data.last_name
            this.payload.first_name = this.data.first_name
            this.payload.middle_name = this.data.middle_name
            this.payload.work_experience = this.data.work_experience.toString()
            this.payload.birthday = new Date(this.data.birthday).getTime()
            this.payload.experience_date = new Date(this.data.experience_date).getTime()
            this.payload.country_id = this.data.country.id
            this.payload.region_id = this.data.region.id
            this.payload.city_id = this.data.city.id
            this.payload.current_region_id = this.data.current_region.id
            this.payload.current_city_id = this.data.current_city.id
            this.payload.address = this.data.address
            this.payload.nationality_id = this.data.nationality?.id
            this.payload.sex = this.data?.sex
            this.payload.education = this.data?.education
            // JSHSHIR: `pii-edit-full` bo'lsa haqiqiy qiymat keladi, aks holda maskali — maydon bo'sh, placeholder'da.
            const pin = this.data.pin?.toString() ?? null
            this.pinMasked = Utils.isMasked(pin) ? pin : null
            this.payload.pin = Utils.isMasked(pin) ? null : pin
            // this.payload.inn = this.data.inn?.toString()
            this.payload.marital_status = this.data.marital_status?.id
            this.payload.table_number = this.data.table_number?.toString() ?? null
            this.payload.company_funded_education = Boolean(this.data.company_funded_education)

            this.positionList = this.data.positions
            this.districts = [this.data.city]
            this.currentDistricts = [this.data.current_city]
            componentStore.countryList = [this.data.country]

            if (this.data.region.id === this.data.current_region.id) {
              componentStore.regionList = [{ ...this.data.region }]
            } else {
              componentStore.regionList = [{ ...this.data.region }, { ...this.data.current_region }]
            }

            this.photos = this.data.photos.map((v) => ({
              id: v.id,
              blob: null,
              base64: v.photo,
              url: v.photo,
              current: v.current
            }))

            if (this.photos.filter((v) => v.current).length > 0) {
              this.mainImgId = this.photos.filter((v) => v.current > 0)[0].id
            } else {
              this.mainImgId = this.photos?.[0]?.id
            }

            this.payload.phones =
              Array.isArray(this.data.phones) && this.data.phones?.length > 0
                ? this.data.phones.map((v, index) => ({
                    id: v.id,
                    // Maskali raqam — maydon bo'sh, `masked` placeholder'da; haqiqiy raqam to'g'ridan-to'g'ri maydonda.
                    phone: Utils.isMasked(v.phone) ? '' : '+998' + v.phone,
                    masked: Utils.isMasked(v.phone) ? v.phone : null,
                    main: this.data.profile ? Boolean(v.main) : index === 0,
                    exist: true
                  }))
                : [
                    {
                      id: uuidv4(),
                      phone: '',
                      main: true,
                      exist: false
                    }
                  ]

            this.rolesList = []
            for (const role of this.data.profile?.roles) {
              const roles = role.organizations.map((x) => ({
                ...x,
                roleName: role?.name,
                roleId: role?.id,
                roleKey: role?.key,
                roleScope: role?.department_scope,
                locked: !!role?.locked
              }))
              this.rolesList = [...this.rolesList, ...roles]
            }
          } catch (error) {}
        })
        .finally(() => {
          this.loading = false
        })
    },
    buildBodyData() {
      // Yozilgan raqam (998 siz); bo'sh yoki faqat "+998" — o'zgartirilmagan.
      const typed = (v) => String(v.phone ?? '').replace(/\D/g, '').replace(/^998/, '')
      const main = this.payload.phones.find((v) => v.main)
      const pin = String(this.payload.pin ?? '').replace(/\D/g, '')
      return {
        ...this.payload,
        // JSHSHIR faqat yangisi yozilganda yuboriladi.
        pin: pin || undefined,
        birthday: Utils.timeToZone(this.payload.birthday),
        experience_date: Utils.timeToZone(this.payload.experience_date),
        // Tabel raqami kiritilganidek (0086) — songa aylantirilmaydi; bo'sh bo'lsa null.
        table_number: this.payload.table_number || null,
        user_phone: main && typed(main) ? typed(main) : undefined,
        user_phone_id: main && !typed(main) && main.exist ? main.id : undefined,
        phones: this.payload.phones.filter((v) => typed(v)).map(typed),
        keep_phone_ids: this.payload.phones.filter((v) => v.exist && !typed(v)).map((v) => v.id)
      }
    },
    savePersonalInfo(isUpdatePassword = false) {
      this.loading = true
      const data = {
        ...this.buildBodyData(),
        ...(isUpdatePassword ? { update_password: true } : {})
      }
      const id = this.workerId
      $ApiService.workerService
        ._update({ data, id })
        .then(() => {
          this._index()
        })
        .finally(() => {
          this.loading = false
        })
    },
    savePhoto() {
      const photos = this.photos
        .filter((v) => v.blob !== null)
        .map((v) => ({
          current: this.mainImgId === v.id,
          photo: v.base64
        }))
      const worker_id = this.workerId
      if (photos.length > 0) {
        this.loading = true
        for (let i = 0; i < photos.length; i++) {
          const data = {
            worker_id,
            ...photos[i]
          }
          $ApiService.photoService._create({ data }).then((res) => {
            this.photos = res.data.data.map((v) => ({
              id: v.id,
              blob: null,
              base64: v.photo,
              url: v.photo,
              current: v.current
            }))
            if (this.photos.filter((v) => v.current > 0).length > 0) {
              this.mainImgId = this.photos.filter((v) => v.current > 0)[0].id
            }
          })
        }
        this.loading = false
        // this._index()
      } else if (this.photos.length > 0) {
        this.loading = true
        const data = {
          current: true,
          photo: null
        }
        $ApiService.photoService
          ._update({ data, id: this.mainImgId })
          .then(() => {
            this._index()
          })
          .finally(() => {
            this.loading = false
          })
      }
    },
    _deletePhoto(id) {
      this.loading = true
      $ApiService.photoService
        ._delete({ id })
        .then(() => {
          this._index()
        })
        .finally(() => {
          this.loading = false
        })
    },
    _district() {
      let region_id = this.payload.region_id
      this.districtLoading = true
      $ApiService.districtService
        ._index({ params: { page: 1, per_page: 1000, region_id } })
        .then((res) => {
          this.districts = res.data.data.data
        })
        .finally(() => {
          this.districtLoading = false
        })
    },
    _currentDistrict() {
      let region_id = this.payload.current_region_id
      this.currentDistrictLoading = true
      $ApiService.districtService
        ._index({ params: { page: 1, per_page: 1000, region_id } })
        .then((res) => {
          this.currentDistricts = res.data.data.data
        })
        .finally(() => {
          this.currentDistrictLoading = false
        })
    },
    _indexPassport() {
      this.passportLoading = true
      const params = {
        uuid: this.elementId
      }
      $ApiService.passportService
        ._index({ params })
        .then((res) => {
          this.passportList = res.data.data.map((v) => ({
            id: v.id,
            // Maskali seriya — maydon bo'sh, joriy qiymat `serialMasked` da (yozilmasa yuborilmaydi).
            serial_number: Utils.isMasked(v.serial_number) ? '' : v.serial_number,
            serialMasked: Utils.isMasked(v.serial_number) ? v.serial_number : null,
            address: v.address,
            from_date: new Date(v.from_date).getTime(),
            to_date: new Date(v.to_date).getTime(),
            file: {
              name: v.file
            },
            exist: true
          }))
        })
        .finally(() => {
          this.passportLoading = false
        })
    },
    _storePassport(data) {
      this.passportLoading = true
      $ApiService.passportService
        ._create({ data })
        .then(() => {
          this._indexPassport()
        })
        .finally(() => {
          this.passportLoading = false
        })
    },
    _updatePassport(data, id) {
      this.passportLoading = true
      $ApiService.passportService
        ._update({ data, id })
        .then(() => {
          this._indexPassport()
        })
        .finally(() => {
          this.passportLoading = false
        })
    },
    _deletePassport(id) {
      this.passportLoading = true
      $ApiService.passportService
        ._delete({ id })
        .then(() => {
          this._indexPassport()
        })
        .finally(() => {
          this.passportLoading = false
        })
    },
    _indexForeignPassport() {
      this.foreignPassportLoading = true
      const params = {
        uuid: this.elementId
      }
      $ApiService.foreignPassportService
        ._index({ params })
        .then((res) => {
          this.foreignPassportList = res.data.data.map((v) => ({
            id: v.id,
            // Maskali seriya — maydon bo'sh, joriy qiymat `serialMasked` da (yozilmasa yuborilmaydi).
            serial_number: Utils.isMasked(v.serial_number) ? '' : v.serial_number,
            serialMasked: Utils.isMasked(v.serial_number) ? v.serial_number : null,
            given_place: v.given_place,
            from_date: new Date(v.from_date).getTime(),
            to_date: new Date(v.to_date).getTime(),
            file: {
              name: v.file
            },
            exist: true
          }))
        })
        .finally(() => {
          this.foreignPassportLoading = false
        })
    },
    _storeForeignPassport(data) {
      this.foreignPassportLoading = true
      $ApiService.foreignPassportService
        ._create({ data })
        .then(() => {
          this._indexForeignPassport()
        })
        .finally(() => {
          this.foreignPassportLoading = false
        })
    },
    _updateForeignPassport(data, id) {
      this.foreignPassportLoading = true
      $ApiService.foreignPassportService
        ._update({ data, id })
        .then(() => {
          this._indexForeignPassport()
        })
        .finally(() => {
          this.foreignPassportLoading = false
        })
    },
    _deleteForeignPassport(id) {
      this.foreignPassportLoading = true
      $ApiService.foreignPassportService
        ._delete({ id })
        .then(() => {
          this._indexForeignPassport()
        })
        .finally(() => {
          this.foreignPassportLoading = false
        })
    },
    openVisible(data) {
      this.visible = data
    },
    _deleteRole(data, id) {
      $ApiService.workerService._deleteRole({ data, id }).then(() => {
        this._index()
        this._userRole()
      })
    },
    _setActiveRole(data, id) {
      $ApiService.workerService._setActiveRole({ data, id }).then(() => {
        this._index()
        this._userRole()
      })
    },
    _storeRole(data, id) {
      this.roleLoading = true
      $ApiService.workerService
        ._storeRole({ data, id })
        .then(() => {
          this._index()
          this._userRole()
        })
        .then(() => (this.rolePayload.role = null))
        .finally(() => {
          this.roleLoading = false
        })
    },
    _attachUserRole(data) {
      this.roleLoading = true
      $ApiService.workerService
        ._attachUserRole({ data })
        .then(() => {
          this.rolePayload.role = null
          this._userRole()
        })
        .finally(() => {
          this.roleLoading = false
        })
    },
    _setActiveUserRole(data) {
      return $ApiService.workerService._setActiveUserRole({ data }).then(() => this._userRole())
    },
    _detachUserRole(data) {
      return $ApiService.workerService._detachUserRole({ data }).then(() => {
        this._userRole()
      })
    },
    _updatePassword(workerId) {
      this.roleLoading = true
      $ApiService.workerService
        ._update({ data: { update_password: true }, id: workerId })
        .then(() => {
          window.$message?.success('Parol yangilandi')
        })
        .finally(() => {
          this.roleLoading = false
        })
    },
    // Hisob yaratish — muvaffaqiyatда ro'yxat yangilanadi (qator `has_account: true` bo'ladi).
    _createUser() {
      this.createUserLoading = true
      $ApiService.workerService
        ._createUser({
          data: {
            worker_uuid: this.createUserPayload.worker_uuid,
            phone: this.createUserPayload.phone,
            password: this.createUserPayload.password || undefined
          }
        })
        .then(() => {
          this.createUserVisible = false
          this.createUserPayload = { worker_uuid: null, phone: null, password: null }
          this.createUserWorker = null
          this._userRole()
        })
        .finally(() => {
          this.createUserLoading = false
        })
    },
    _updateUserPassword() {
      this.passwordLoading = true
      $ApiService.workerService
        ._updateUserPassword({ data: this.passwordPayload })
        .then(() => {
          window.$message?.success('Parol yangilandi')
          this.passwordVisible = false
          this.passwordPayload = { uuid: null, password: null }
        })
        .finally(() => {
          this.passwordLoading = false
        })
    },
    _userRole() {
      this.userRoleLoading = true
      const params = {
        ...this.userRoleParams,
        organizations: this.userRoleParams.organizations.map((v) => v.id).toString() || undefined,
        departments: this.userRoleParams.departments.toString() || undefined,
        role: this.userRoleParams.role || undefined,
        account: this.userRoleParams.account || undefined
      }
      $ApiService.workerService
        ._userRole({ params })
        .then((res) => {
          this.userRoleList = res.data.data.data
          this.userRoleTotal = res.data.data.total
        })
        .finally(() => {
          this.userRoleLoading = false
        })
    },

    resetForm() {
      this.elementId = null
      // this.payload.pin = null
      this.payload.position = null
    },

    resetWorkerDisabilityForm() {
      this.workerDisabilityElementId = null
      this.workerDisabilityPayload.number = null
      this.workerDisabilityPayload.from = new Date().setHours(0, 0, 0, 0)
      this.workerDisabilityPayload.to = null
      this.workerDisabilityPayload.comment = null
      this.workerDisabilityPayload.level = 1
      this.workerDisabilityPayload.is_lifelong = false
    },

    _indexWorkerDisability() {
      this.workerDisabilityLoading = true
      $ApiService.workerDisabilityService
        ._index({ params: { uuid: this.data?.uuid } })
        .then((res) => {
          this.workerDisabilityList = res.data.data
        })
        .finally(() => {
          this.workerDisabilityLoading = false
        })
    },

    _createWorkerDisability() {
      this.workerDisabilitySaveLoading = true
      const { is_lifelong } = this.workerDisabilityPayload
      const data = {
        uuid: this.data?.uuid,
        number: this.workerDisabilityPayload.number,
        level: this.workerDisabilityPayload.level,
        from: Utils.timeToZone(this.workerDisabilityPayload.from),
        to: is_lifelong ? null : Utils.timeToZone(this.workerDisabilityPayload.to),
        comment: this.workerDisabilityPayload.comment
      }
      $ApiService.workerDisabilityService
        ._create({ data })
        .then(() => {
          this.workerDisabilityVisible = false
          this._indexWorkerDisability()
        })
        .finally(() => {
          this.workerDisabilitySaveLoading = false
        })
    },

    _updateWorkerDisability() {
      this.workerDisabilitySaveLoading = true
      const { is_lifelong } = this.workerDisabilityPayload
      const data = {
        uuid: this.data?.uuid,
        number: this.workerDisabilityPayload.number,
        level: this.workerDisabilityPayload.level,
        from: Utils.timeToZone(this.workerDisabilityPayload.from),
        to: is_lifelong ? null : Utils.timeToZone(this.workerDisabilityPayload.to),
        comment: this.workerDisabilityPayload.comment
      }
      $ApiService.workerDisabilityService
        ._update({ data, id: this.workerDisabilityElementId })
        .then(() => {
          this.workerDisabilityVisible = false
          this._indexWorkerDisability()
        })
        .finally(() => {
          this.workerDisabilitySaveLoading = false
        })
    },

    _deleteWorkerDisability() {
      this.workerDisabilityDeleteLoading = true
      $ApiService.workerDisabilityService
        ._delete({ id: this.workerDisabilityElementId })
        .then((res) => {
          if (res.status === 200) {
            this.workerDisabilityVisible = false
            this._indexWorkerDisability()
          }
        })
        .finally(() => {
          this.workerDisabilityDeleteLoading = false
        })
    }
  }
})
