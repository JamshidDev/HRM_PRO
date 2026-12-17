import Utils from '@/utils/Utils.js'
import { AppLayouts, AppPaths } from '@/utils/index.js'
import { isSalary1cEnabled } from '@/utils/featureFlags.js'

export const accountantRoutes = [
  {
    path: Utils.routeAccountantPathMaker(AppPaths.UploadReport),
    component: () => import('@/pages/accountant/report/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.PaymentAnalysis),
    component: () => import('@/pages/accountant/paymentAnalysis/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  // Oylik nazorati — permission (economist-salary-control-read) + org-scope bilan boshqariladi.
  {
    path: Utils.routeAccountantPathMaker(AppPaths.SalaryControl),
    component: () => import('@/pages/accountant/salaryControl/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.MonthReport),
    component: () => import('@/pages/accountant/monthReport/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.TaxFour),
    component: () => import('@/pages/accountant/taxFour/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.TaxFive),
    component: () => import('@/pages/accountant/taxFive/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.Dashboard),
    component: () => import('@/pages/accountant/dashboard/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.SalaryCategory),
    component: () => import('@/pages/accountant/salaryCategory/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.SalaryReport),
    component: () => import('@/pages/accountant/salaryReport/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.PensionPayment),
    component: () => import('@/pages/accountant/pensionPayment/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.TariffGrid),
    component: () => import('@/pages/accountant/tariffGrid/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  // Oylik hisobot (1C) — vaqtincha yashirin (DAS-20979), flag: utils/featureFlags.js
  ...(isSalary1cEnabled
    ? [
        {
          path: Utils.routeAccountantPathMaker(AppPaths.Salary1c),
          component: () => import('@/pages/accountant/salary1c/page.vue'),
          meta: {
            layout: AppLayouts.main
          }
        }
      ]
    : []),
  {
    path: Utils.routeAccountantPathMaker(AppPaths.Report),
    component: () => import('@/pages/hrm/report/ReportPage.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.Approval),
    component: () => import('@pages/accountant/staffingApproval/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.UploadSourceConfig),
    component: () => import('@/pages/accountant/uploadSourceConfig/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  },
  {
    path: Utils.routeAccountantPathMaker(AppPaths.SalaryHidden),
    component: () => import('@/pages/accountant/salaryHidden/page.vue'),
    meta: {
      layout: AppLayouts.main
    }
  }
]
