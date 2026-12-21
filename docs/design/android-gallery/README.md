# 仓鼠记账 Android 实现走查

2026 年 12 月 13 日，用 Android 专用模拟器和示例账本走查。主画面为 412 × 892 dp。截图记录本轮原生 APK 的实际渲染，包含系统状态栏、导航条和示例数据。不同构建的截图可能有细微差异。

## 核心流程

| 资产管理            | 资产分析                  | 账户详情                 |
| ------------------- | ------------------------- | ------------------------ |
| ![资产](assets.png) | ![资产分析](analysis.png) | ![账户详情](account.png) |

| 首页              | 全部账单           | 记一笔               |
| ----------------- | ------------------ | -------------------- |
| ![首页](home.png) | ![账单](bills.png) | ![记一笔](entry.png) |

| 选择图标               | 转账前核对                | 放弃修改                 |
| ---------------------- | ------------------------- | ------------------------ |
| ![账户图标](icons.png) | ![转账核对](transfer.png) | ![放弃修改](discard.png) |

| 收支分析             | 月账单               | 年账单              |
| -------------------- | -------------------- | ------------------- |
| ![分析](reports.png) | ![月账单](month.png) | ![年账单](year.png) |

| 账单日历              | 预算                | 工具               |
| --------------------- | ------------------- | ------------------ |
| ![日历](calendar.png) | ![预算](budget.png) | ![工具](tools.png) |

| 添加账户             | 输入金额                | 金额校验                    |
| -------------------- | ----------------------- | --------------------------- |
| ![添加账户](add.png) | ![数字键盘](keypad.png) | ![金额校验](keys-error.png) |

## 页面与状态对照

编号沿用 Android 视觉稿。相同模板的不同账户、不同筛选和不同数据状态共用页面。下表用于定位实现，截图只覆盖列出的状态。

| 稿件编号 | 主要实现                                                                                            | 本轮核对内容                                                                                 |
| -------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 001–005  | AppShell、AppNavigation、AppHeader、ToolsScreen                                                     | 首页、账单、记一笔、资产、工具。工具页保留底部入口，二级页面可返回。                         |
| 006–046  | AssetsScreen、AssetAllocation、AssetAccountDetail、AccountEditor、BalanceCalibration、AssetTransfer | 资产、负债、净资产三个口径，隐藏金额，账户历史，12 种账户图标，转账预览，校准和还款测试。    |
| 047–066  | TransactionsScreen、SavedFilters、RecordFilters、RecordDetail、RecordMetadataEditor                 | 搜索、筛选、按日小计、原始流水、删除和恢复确认。                                             |
| 067–086  | SimpleEntryEditor、EntryKeypad、AdvancedEntryEditor、EntrySplitFields                               | 分类选中、数字键盘、连续记账、备注与标签、高级交易。[查看金额校验](keys-error.png)           |
| 087–109  | CalendarScreen、ReportsScreen、StatementPanel、BudgetScreen                                         | 账期区间、收入与支出、标签、年账单选月、日历及预算。[查看预算表单](budget-edit.png)          |
| 110–134  | ImportScreen、ReviewScreen、AiScreen、PaymentInboxScreen                                            | 示例账本与个人账本分离，保留字段核对、重复核对、支付通知及草稿流程。[查看文字与凭证](ai.png) |
| 135–151  | RecurringScreen、PlanningScreen、FinanceFormSheet                                                   | 周期、订阅、借贷、储蓄目标和通知，表单底部保留保存操作。                                     |
| 152–176  | BooksScreen、NetworkScreen、SyncScreen、BackupScreen                                                | 账本切换与归档、家庭成员、同步、备份和导出使用现有控制器。                                   |
| 177–203  | AccountScreen、AccountForm、SecurityPanel、CategoriesScreen、PreferencesScreen                      | 登录与设备、令牌、分类、主题、隐私和提醒。密码找回沿用管理员重置流程。                       |
| 204–213  | LedgerSnackbar、RecordConflictNotice、FormSheet、LedgerLoading                                      | 撤销、字段错误、放弃修改、版本冲突与恢复提示。加载最新记录前需再次确认。                     |

## 核对记录

- 仓库完整检查 `npm run check` 通过，包含 149 个测试文件中的 824 个测试，以及 67 个独立服务端测试。开发签名的原生 APK 构建与模拟器覆盖安装通过。

- 示例账本有 3 个资产账户和 1 个负债账户。资产 6,655.75 元，负债 485.00 元，净资产 6,170.75 元。没有为凑齐视觉稿中的账户数写入示例交易。
- 转账预览按选定交易时间投影。测试账户甲从 3,759.00 元变为 3,259.00 元，测试账户乙从 1,571.75 元变为 2,071.75 元。在模拟器中返回并放弃草稿。自动化测试另行核对提交后的余额、收支和预览失效。
- [320 dp 资产](small-assets.png)、[320 dp 记账](small-entry.png)、[窄屏键盘](small-keypad.png)、[360 dp 大字资产](large-assets.png)、[大字排行](large-analysis.png)、[大字记账](large-entry.png)、[大字键盘](large-keypad.png)为窄屏抽查。大字模式使用系统字体缩放 1.3 倍，允许图例换行和表单滚动。
- 尚未对 213 张稿件逐一做像素比对。Android 日期、时间、文件选择及授权界面沿用系统组件。未连接个人服务验证登录、多人协作、支付通知采集、模型识别和真实备份恢复。未新增服务端同步历史或修改账本结构。
