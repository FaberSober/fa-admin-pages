import type { ConditionQuery, Fa, FaEnums } from '@fa/ui';

namespace Admin {
  // -------------------------------------------- 系统-配置表 --------------------------------------------
  /**
   * 配置-查询场景
   */
  export interface ConfigScene extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 业务模块 */
    biz: string;
    /** 配置名称 */
    name: string;
    /** 配置JSON */
    data: ConditionQuery.CondGroup[];
    /** 是否系统 */
    defaultScene: boolean;
    /** 是否默认 */
    hide: boolean;
    /** 是否系统默认 */
    system: boolean;
    /** 排序ID */
    sort: number;
  }

  /**
   * 配置-通用
   */
  export interface Config<T = any> extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 业务模块 */
    biz: string;
    /** 配置类型 */
    type: FaEnums.ConfigType;
    /** 配置JSON */
    data: T;
  }

  /**
   * 配置-查询场景
   */
  export interface ConfigSys extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 配置JSON */
    data: ConfigSysConfig;
  }

  export interface ConfigSysConfig {
    /** 网站标题 */
    title: string;
    /** [网站]标题 */
    titleColor: string;
    /** [网站]副标题 */
    subTitle: string;
    /** [网站]版权信息 */
    cop: string;
    /** [网站]版权信息 */
    copColor: string;
    /** [网站]登录背景图 */
    loginBg: string;
    /** 登录页面样式 */
    loginPageType: string;
    /** 顶部菜单条样式 */
    topMenuBarStyle: string;
    /** [网站]logo */
    logo: string;
    /** [网站]logo带文字 */
    logoWithText: string;
    /** [网站]微信小程序 */
    wxminiapp: string;
    /** [官网]地址 */
    portalLink: string;
    /** [Web]redis web管理页面地址 */
    phpRedisAdmin: string;
    /** [Web]SocketIO服务地址 */
    socketUrl: string;
    /** [存储]当前激活存储 */
    storeActive: string;
    /** [存储][本地]目录 */
    storeLocalPath: string;
    /** ------------------------- [存储][Minio] -------------------------  */
    minioAk: string;
    minioSk: string;
    minioEndPoint: string;
    minioBucketName: string;
    minioDomain: string;
    minioBasePath: string;
    /** ------------------------- [存储][七牛云] -------------------------  */
    qiniuAk: string;
    qiniuSk: string;
    qiniuBucketName: string;
    qiniuDomain: string;
    qiniuBasePath: string;
    /** 七牛空间访问类型；旧配置缺省为公开 */
    qiniuAccessType?: 'PUBLIC' | 'PRIVATE' | null;
    /** ------------------------- [存储]End -------------------------  */
    /** [安全]是否开启验证码 */
    safeCaptchaOn: boolean;
    /** [安全]密码类型 */
    safePasswordType: FaEnums.ConfigSysSafePasswordTypeEnum;
    /** [安全]密码最小长度 */
    safePasswordLenMin: number;
    /**[安全]密码最大长度 */
    safePasswordLenMax: number;
    /** [安全]token有效时长(小时) */
    safeTokenExpireHour: number;
    /** 是否开启按月归档 */
    logArchiveEnabled: boolean;
    /** 归档日志保留策略 */
    logArchiveRetentionPolicy: 'FOREVER' | 'MONTHS';
    /** 保留归档月数 */
    logArchiveRetentionMonths: number;
    /** Telemetry 异常明细保留天数 */
    telemetryErrorEventRetentionDays: number;
    /** Telemetry 统计明细保留天数 */
    telemetryStatEventRetentionDays: number;
  }

  // -------------------------------------------- 系统配置参数 --------------------------------------------
  export interface SystemConfigPo {
    /** [网站]标题 */
    title: string;
    /** [网站]标题 */
    titleColor: string;
    /** [网站]副标题 */
    subTitle: string;
    /** [网站]副标题 */
    subTitleColor: string;
    /** [网站]版权信息 */
    cop: string;
    /** [网站]版权信息 */
    copColor: string;
    /** [网站]登录背景图 */
    loginBg: string;
    /** 登录页面样式 */
    loginPageType: string;
    /** 顶部菜单条样式 */
    topMenuBarStyle: string;
    /** [网站]logo */
    logo: string;
    /** [网站]logo带文字 */
    logoWithText: string;
    /** [网站]微信小程序 */
    wxminiapp: string;
    /** [官网]地址 */
    portalLink: string;
    /** [Web]redis web管理页面地址 */
    phpRedisAdmin: string;
    /** [Web]SocketIO服务地址 */
    socketUrl: string;
    /** [Web]kkFileViewU服务地址 */
    kkFileViewUrl: string;
    /** [Web]是否离线环境 */
    offline: boolean;
    /** [租户]是否开启租户 */
    tenantEnabled: boolean;
    /** [安全]是否开启验证码 */
    safeCaptchaOn: boolean;
    /** [安全]是否开启注册 */
    safeRegistrationOn: boolean;
    /** [安全]密码类型 */
    safePasswordType: FaEnums.ConfigSysSafePasswordTypeEnum;
    /** [安全]密码最小长度 */
    safePasswordLenMin: number;
    /** [安全]密码最大长度 */
    safePasswordLenMax: number;
  }

  // -------------------------------------------- 系统-字典值 --------------------------------------------
  /** 字典分类 */
  export interface Dict extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 编码 */
    code: string;
    /** 名称 */
    name: string;
    /** 上级节点 */
    parentId: number;
    /** 数值类型 */
    type: FaEnums.DictTypeEnum;
    /** 排序ID */
    sortId: number;
    /** 描述 */
    description: string;
    /** options */
    options: Option[];
    /** 字典值 */
    value: string;
  }

  export interface Option {
    /** ID */
    id: number;
    /** 字典值 */
    value: string;
    /** 字典文本 */
    label: string;
    /** 删除状态 */
    deleted?: boolean;
  }

  /** BASE-字典值 */
  export interface DictData extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 上级节点 */
    parentId: number;
    /** 字典分类ID */
    dictId: number;
    /** 排序ID */
    sortId: number;
    /** 字典键 */
    label: string;
    /** 字典值 */
    value: string;
    /** 是否默认值：0否 1是 */
    isDefault: boolean;
    /** 是否生效：0否 1是 */
    valid: boolean;
    /** 描述 */
    description: string;
    // ----------------- show cols -----------------
    /** 字典分类 */
    dictName: string;
  }

  // -------------------------------------------- 系统-告警信息 --------------------------------------------
  /** BASE-告警信息 */
  export interface Alert extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 告警内容 */
    content: string;
    /** 告警类型 */
    type: string;
    /** 是否处理 */
    deal: boolean;
    /** 负责人 */
    dutyStaff: string;
    /** 处理人 */
    dealStaff: string;
    /** 处理时间 */
    dealTime: string;
    /** 处理描述 */
    dealDesc: string;
  }

  // -------------------------------------------- 系统-中国行政地区表 --------------------------------------------

  /** 中国行政地区表 */
  export interface Area extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 层级 */
    level: FaEnums.AreaLevel;
    /** 父级行政代码 */
    parentCode: number;
    /** 行政代码 */
    areaCode: number;
    /** 邮政编码 */
    zipCode: number;
    /** 区号 */
    cityCode: number;
    /** 名称 */
    name: string;
    /** 简称 */
    shortName: string;
    /** 组合名 */
    mergerName: string;
    /** 拼音 */
    pinyin: string;
    /** 经度 */
    lng: number;
    /** 纬度 */
    lat: number;
  }

  // -------------------------------------------- 系统-部门 --------------------------------------------
  export interface Department extends Fa.BaseTreeDelEntity {
    /** ID */
    id: string;
    /** 上级节点 */
    parentId: string;
    /** 名称 */
    name: string;
    /** 描述 */
    description: string;
    /** 排序 */
    sort: number;
    /** 类型  */
    type: FaEnums.DepartmentType;
    /** 负责人ID  */
    managerId: string;
  }

  export interface DepartmentVo extends Department {
    /** 负责人  */
    manager?: User;
  }

  // -------------------------------------------- 系统-用户 --------------------------------------------
  /** 用户 */
  export interface User extends Fa.BaseDelEntity {
    /**  */
    id: string;
    /** 部门ID  */
    departmentId: string;
    /** 账户  */
    username: string;
    /** 密码  */
    password: string;
    /** 姓名  */
    name: string;
    /** 生日  */
    birthday: string;
    /** 地址  */
    address: string;
    /** 手机号  */
    tel: string;
    /** 邮箱  */
    email: string;
    /** 性别  */
    sex: FaEnums.SexEnum;
    /** 状态是否有效  */
    status: boolean;
    /** 是否允许访问后台管理端 */
    adminEnabled: boolean;
    /** 描述  */
    roleNames: string;
    /** 描述  */
    description: string;
    /** 头像URL  */
    img: string;
    /** api token  */
    apiToken: string;
    /** 开放平台的唯一标识符 */
    wxUnionId: string;
    /** 微信小程序用户唯一标识 */
    wxMaOpenid: string;
    /** 工作状态 */
    workStatus: FaEnums.UserWorkStatusEnum;
    /** 最后在线时间 */
    lastOnlineTime: string;
    /** 是否超级管理员 */
    superAdmin: boolean;
    // ------------- show cols -------------
    /** 部门名称  */
    departmentName: string;
    /** 职位名称  */
    postName: string;
  }

  export interface UserWeb extends User {
    /** 部门名称  */
    departmentName: string;
    /** 职位名称  */
    postName: string;
    /** 角色名称  */
    roleNames: string;
  }

  /** BASE-用户token */
  export interface UserToken extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 用户ID */
    userId: string;
    /** 是否有效 */
    valid: string;
    /** 备注 */
    remark: string;
  }

  /** BASE-用户设备 */
  export interface UserDevice extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 所属用户ID */
    userId: string;
    /** 设备ID */
    deviceId: string;
    /** 设备型号 */
    model: string;
    /** 设备厂商 */
    manufacturer: string;
    /** 系统 */
    os: string;
    /** 系统版本号 */
    osVersion: string;
    /** 是否允许访问 */
    enable: boolean;
    /** 最后在线时间 */
    lastOnlineTime: string;
    // ----------------- show cols -----------------
    /** 所属用户名称  */
    userName: string;
  }

  // -------------------------------------------- 系统-上传文件 --------------------------------------------
  export interface FileSave extends Fa.BaseDelEntity {
    /** ID */
    id: string;
    /** 文件访问地址 */
    url: string;
    /** 文件大小，单位字节 */
    size: number;
    /** 文件名 */
    filename: string;
    /** 原始文件名 */
    originalFilename: string;
    /** 基础存储路径 */
    basePath: string;
    /** 存储路径 */
    path: string;
    /** 文件扩展名 */
    ext: string;
    /** MIME类型 */
    contentType: string;
    /** 存储平台 */
    platform: string;
    /** 缩略图访问路径 */
    thUrl: string;
    /** 缩略图名称 */
    thFilename: string;
    /** 缩略图大小，单位字节 */
    thSize: string;
    /** 缩略图MIME类型 */
    thContentType: string;
    /** 文件所属对象id */
    objectId: string;
    /** 文件所属对象类型，例如用户头像，评价图片 */
    objectType: string;
    /** 附加属性 */
    attr: string;
    /** md5 */
    md5: string;
  }

  /** 授权状态 */
  export type LicenseMode = 'ONLINE' | 'OFFLINE';

  export type LicenseState =
    | 'ACTIVE'
    | 'GRACE'
    | 'BYPASSED'
    | 'EXPIRED'
    | 'DISABLED'
    | 'MACHINE_MISMATCH'
    | 'INVALID'
    | 'TIME_ANOMALY'
    | 'BLOCKED'
    | 'UNCONFIGURED';

  export interface LicenseStatus {
    enabled: boolean;
    mode: LicenseMode;
    status: LicenseState;
    canViewDiagnostics: boolean;
    machineId?: string | null;
    licenseId?: string | null;
    product?: string | null;
    customer?: string | null;
    issuedAt?: string | null;
    expireAt?: string | null;
  }

  export interface LicenseRecoveryStatus {
    matched: boolean;
    uploadAllowed: boolean;
    mode?: LicenseMode | null;
    status?: LicenseState | null;
  }

  /** BASE-通用业务附件表 */
  export interface FileBiz extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 主业务ID */
    mainBizId: string;
    /** 业务ID */
    bizId: string;
    /** 业务类型 */
    type: string;
    /** 附件ID */
    fileId: string;
    /** 附件名称 */
    fileName: string;
  }

  // -------------------------------------------- 系统-通知与公告 --------------------------------------------
  /** BASE-通知与公告 */
  export interface Notice extends Fa.BaseDelEntity {
    /** 所属租户，仅服务端赋值 */
    readonly tenantId?: string | null;
    /** ID */
    id: number;
    /** 标题  */
    title: string;
    /** 内容  */
    content: string;
    /** 是否有效  */
    status: boolean;
    /** 是否强提醒  */
    strongNotice: boolean;
  }

  // -------------------------------------------- 系统-系统定时任务 --------------------------------------------
  /** 系统定时任务 */
  export interface JobFlowNodeRun {
    id: number; flowLogId: number; nodeId: string; clazzPath: string; nodeName: string; attempt: number;
    jobLogId?: number; status: number; beginTime?: string; endTime?: string; reason?: string; crtTime?: string; updTime?: string;
  }
  export interface JobFlowHistoryStats { total: number | string; doing: number | string; stopping?: number | string; stopped?: number | string; success: number | string; failed: number | string; unconfirmed: number | string; durationSamples: number | string; avgDurationMs: number | string | null }
  export interface RegisteredJob { clazzPath: string; name: string; group: string; description: string; tags: string[]; sort: number; deprecated: boolean }

  export interface JobFlowLogOrigin { jobId: number; flowLogId: number; nodeId: string; nodeName: string; flowName: string }
  export interface JobFlowRun { log: JobLog; nodes: JobFlowNodeRun[]; definition: Record<string, unknown> }

  export interface JobFlowPreflight {
    jobId: number;
    jobName: string;
    maxConcurrency: number;
    nodeCount: number;
    edgeCount: number;
    layers: { id: string; name: string; clazzPath: string; predecessors: string[] }[][];
    repeatedClasses: string[];
  }

  export interface Job extends Fa.BaseDelEntity {
    categoryId?: number | null;
    jobType?: number;
    flowDefinition?: string;
    /** 服务端维护的当前流程定义版本 */
    readonly currentDefinitionVersionId?: number | null;
    /**  */
    id: number;
    /** 任务名称  */
    jobName: string;
    /** cron表达式  */
    cron: string;
    /** 是否启动  */
    status: boolean;
    /** 任务执行方法  */
    clazzPath: string;
    /** 任务描述  */
    jobDesc: string;
    /** 从下一次执行起记录文件日志 */
    detailLogEnabled?: boolean;
    /** 最近一轮的执行记录，以下执行信息由服务端维护 */
    readonly lastJobLogId?: number | null;
    readonly lastExecuteTime?: string | null;
    readonly lastEndTime?: string | null;
    readonly lastStatus?: FaEnums.JobLogStatusEnum | null;
    readonly lastDurationMs?: string | null;
    readonly lastDispatchDurationMs?: string | null;
    /** 0：历史旧口径；1：完整跟踪；2：未完整跟踪 */
    readonly lastTrackingVersion?: number | null;
    /** 已知历史记录初始化后持续累计，Long 按字符串传输 */
    readonly executeCount?: string | null;
    readonly successCount?: string | null;
    readonly failCount?: string | null;
    /** 仅包含新口径、完整跟踪且已结束的样本 */
    readonly totalDurationMs?: string | null;
    readonly durationSampleCount?: string | null;
    readonly statsSince?: string | null;
    readonly avgDurationMs?: string | null;
  }

  /** BASE-系统定时任务-执行日志 */
  export interface JobLog {
    jobType?: number; triggerSource?: number; definitionVersionId?: number | null; clazzPath?: string; jobName?: string;
    /** ID */
    id: number;
    /** 任务ID */
    jobId: string;
    /** 执行结果：1-执行中/2-成功/3-停止中/7-已停止/8-未确认/9-失败 */
    status: FaEnums.JobLogStatusEnum;
    /** 执行花费时间 */
    duration: number;
    /** 错误日志 */
    errMsg?: string;
    /** 本次执行日志的相对路径 */
    logPath?: string;
    /** 创建时间 */
    beginTime?: string;
    /** 创建时间 */
    endTime?: string;
    /** 主流程返回时间，未必代表异步业务完成 */
    dispatchEndTime?: string | null;
    dispatchDurationMs?: string | null;
    /** 完整跟踪的整轮毫秒耗时，原 duration 仍为秒 */
    durationMs?: string | null;
    /** 0：历史旧口径；1：完整跟踪；2：未完整跟踪 */
    trackingVersion?: number | null;
  }

  export interface JobLogRead {
    content: string;
    nextOffset: string;
    status: FaEnums.JobLogStatusEnum;
    hasMore: boolean;
    available: boolean;
    message?: string;
  }

  // -------------------------------------------- 系统-消息 --------------------------------------------
  /** Base-消息 */
  export interface Msg extends Fa.BaseDelEntity {
    /** ID */
    id: string;
    /** 来源用户  */
    fromUserName: string;
    /** 来源用户ID  */
    fromUserId: string;
    /** 接收用户  */
    toUserName: string;
    /** 接收用户ID  */
    toUserId: string;
    /** 所属租户ID */
    tenantId?: string;
    /** 消息内容  */
    content: string;
    /** 是否已读  */
    isRead: boolean;
    /** 已读时间  */
    readTime: string;
    /** 业务类型  */
    buzzType: string;
    /** 业务ID  */
    buzzId: string;
    /** 消息来源：1-系统消息，2-流程消息 */
    type: FaEnums.MsgTypeEnum;
    /** 业务JSON数据 */
    buzzContent: string;
  }

  /** 各租户未读消息统计 */
  export interface MsgTenantStatistic {
    tenantUnreadCounts: Record<string, number>;
    totalUnreadCount: number;
  }

  // -------------------------------------------- 系统-URL请求日志 --------------------------------------------
  /** BASE-URL请求日志 */
  export interface LogApi extends Fa.BaseCrtEntity {
    /** 序号 */
    id: string;
    /** 模块 */
    crud: FaEnums.LogCrudEnum;
    /** 模块 */
    biz: string;
    /** 操作 */
    opr: string;
    /** 操作备注 */
    oprRemark: string;
    /** 请求URL */
    url: string;
    /** 请求类型 */
    method: string;
    /** 访问客户端 */
    agent: string;
    /** 操作系统 */
    os: string;
    /** 浏览器 */
    browser: string;
    /** 浏览浏览器版本器版本 */
    version: string;
    /** 客户端来源 */
    faFrom: string;
    /** 客户端版本号 */
    versionCode: string;
    /** 客户端版本名 */
    versionName: string;
    /** 是否为移动终端 */
    mobile: boolean;
    /** 请求花费时间 */
    duration: number;
    /** 省 */
    pro: string;
    /** 市 */
    city: string;
    /** 地址 */
    addr: string;
    /** 请求头 */
    headers: string;
    /** 请求内容 */
    request: string;
    /** 请求体大小 */
    reqSize: number;
    /** 返回内容 */
    response: string;
    /** 返回内容大小 */
    retSize: number;
    /** 返回码 */
    retStatus: string;
    /** 请求备注 */
    remark: string;
  }

  // -------------------------------------------- 系统-登录日志 --------------------------------------------
  /** BASE-登录日志 */
  export interface LogLogin extends Fa.BaseDelEntity {
    /** 序号 */
    id: number;
    /** 访问客户端 */
    agent: string;
    /** 操作系统 */
    os: string;
    /** 浏览器 */
    browser: string;
    /** 浏览器版本 */
    version: string;
    /** 是否为移动终端 */
    mobile: boolean;
    /** 省 */
    pro: string;
    /** 市 */
    city: string;
    /** 地址 */
    addr: string;
  }

  // -------------------------------------------- Telemetry --------------------------------------------
  export type TelemetryClientType = 'WEB' | 'DESKTOP' | 'MOBILE' | 'OTHER';
  export interface TelemetryApp extends Fa.BaseDelEntity {
    id: number;
    appKey: string;
    appCode: string;
    appName: string;
    clientType: TelemetryClientType;
    enabled: boolean;
    remark?: string;
  }
  export type TelemetryIssueStatus = 'OPEN' | 'RESOLVED' | 'IGNORED';

  export interface ClientErrorIssue {
    id: number;
    appId: number;
    clientType: TelemetryClientType;
    fingerprint: string;
    title: string;
    errorType: string;
    status: TelemetryIssueStatus;
    firstSeenTime: string;
    lastSeenTime: string;
    eventCount: number;
    userCount: number;
    latestRelease: string;
  }

  export interface ClientErrorEvent {
    id: number;
    appId: number;
    issueId: number;
    clientType: TelemetryClientType;
    environment: string;
    release: string;
    sessionId: string;
    userId?: string;
    tenantId?: string;
    errorType: string;
    message: string;
    stack?: string;
    breadcrumbs?: unknown;
    context?: unknown;
    occurTime: string;
    createTime: string;
  }

  export type TelemetryStatEventType = 'LOGIN' | 'PAGE_VIEW' | 'ACTION' | 'BUSINESS';

  export interface StatEvent {
    id: number;
    appId: number;
    clientType: TelemetryClientType;
    environment: string;
    release: string;
    sessionId: string;
    userId?: string;
    tenantId?: string;
    eventType: TelemetryStatEventType;
    eventCode: string;
    module?: string;
    bizType?: string;
    bizId?: string;
    result?: string;
    duration?: number;
    properties?: unknown;
    context?: unknown;
    occurTime: string;
    createTime: string;
  }

  export interface TelemetryDashboardOverview {
    activeUserCount: number;
    loginUserCount: number;
    pageViewCount: number;
    businessEventCount: number;
    errorCount: number;
    affectedUserCount: number;
  }

  export interface TelemetryDashboardTrend {
    statDate: string;
    activeUserCount: number;
    loginCount: number;
    pageViewCount: number;
    businessEventCount: number;
    errorCount: number;
  }

  export interface TelemetryDashboardRank {
    name: string;
    primaryCount: number;
    secondaryCount: number;
  }

  export interface TelemetryGlobalDashboardOverview {
    appCount: number;
    enabledAppCount: number;
    activeUserCount: number;
    pageViewCount: number;
    businessEventCount: number;
    errorCount: number;
  }

  export interface TelemetryGlobalDashboardAppRank {
    appId: number;
    appName: string;
    appCode: string;
    clientType: TelemetryClientType;
    enabled: boolean;
    activeUserCount: number;
    pageViewCount: number;
    businessEventCount: number;
    errorCount: number;
    lastReportTime?: string;
  }

  // -------------------------------------------- 系统-实体变更日志 --------------------------------------------
  /** BASE- 实体变更日志 */
  export interface EntityLog extends Fa.BaseCrtEntity {
    /** ID */
    id: number;
    /** 业务类型 */
    bizType: string;
    /** 业务ID */
    bizId: string;
    /** 动作1新增/2更新/3删除 */
    action: FaEnums.EntityLogActionEnum;
    /** 动作内容 */
    content: string;
  }

  /** BASE-系统版本更新日志表 */
  export interface SystemUpdateLog {
    /** ID */
    id: number;
    /** 模块编码 */
    no: string;
    /** 模块名称 */
    name: string;
    /** 版本号 */
    ver: number;
    /** 版本编码 */
    verNo: string;
    /** 备注信息 */
    remark: string;
    /** SQL执行内容 */
    log?: string;
    /** 执行时间 */
    crtTime: string;
    /** 执行状态：1成功/9失败 */
    status: number;
    /** SQL资源文件名 */
    fileName?: string;
    /** SQL内容SHA-256 */
    checksum?: string;
    /** 执行耗时毫秒 */
    durationMs?: number;
    /** 失败堆栈 */
    errorMsg?: string;
  }

  // -------------------------------------------- 系统-server info --------------------------------------------
  export interface ServerInfo {
    cpuInfo: {
      cpuNum: number;
      free: number;
      used: number;
    };
    memory: {
      available: number;
      total: number;
    };
    system: {
      model: string;
      manufacturer: string;
    };
    fileStoreList: FileStore[];
  }

  export interface FileStore {
    uuid: string;
    volume: string;
    name: string;
    totalSpace: number;
    freeSpace: number;
    usableSpace: number;
  }

  // -------------------------------------------- 系统-Redis --------------------------------------------
  export interface RedisOverview {
    dbSize: number;
    redisPrefix: string;
  }

  export interface RedisKeyItem {
    key: string;
    type: string;
    ttlSeconds?: number;
    persistent: boolean;
    size: number;
    summary: string;
  }

  export interface RedisKeyList {
    keyword?: string;
    pattern: string;
    limit: number;
    truncated: boolean;
    items: RedisKeyItem[];
  }

  export interface RedisKeyDetailEntry {
    index?: number;
    field?: string;
    value: string;
    score?: number;
  }

  export interface RedisKeyTreeNode {
    id: string;
    name: string;
    prefix?: string | null;
    key?: string | null;
    keyCount?: number | null;
  }

  export interface RedisKeyTreePage {
    nodes: RedisKeyTreeNode[];
    nextCursor?: string | null;
    matchedKeys: number;
    keyMetadata?: Record<string, { type: string; ttlSeconds: number | string }>;
  }

  export interface RedisStreamEntry {
    id: string;
    timestamp: number | string;
    fields: Record<string, string>;
  }

  export interface RedisStreamConsumerGroup {
    name: string;
    consumers: number;
    pending: number;
    lastDeliveredId?: string;
    entriesRead: number;
    lag: number;
  }

  export interface RedisKeyDetail {
    key: string;
    type: string;
    ttlSeconds?: number;
    persistent: boolean;
    size: number;
    valueText?: string;
    entries?: RedisKeyDetailEntry[];
    streamEntries?: RedisStreamEntry[];
    consumerGroups?: RedisStreamConsumerGroup[];
  }

  // -------------------------------------------- 统一工作日/交易日历 --------------------------------------------
  export type CalendarType = 'OA' | 'TRADING';

  export type CalendarDayType = 'WORKDAY' | 'WEEKEND' | 'HOLIDAY' | 'MAKEUP_WORKDAY' | 'EXCHANGE_CLOSED' | 'SPECIAL_TRADING_DAY';

  export interface BaseCalendar extends Fa.BaseDelEntity {
    id: number;
    calendarCode: string;
    name: string;
    calendarType: CalendarType;
    market?: string;
    timezone: string;
    enabled: boolean;
  }

  export interface BaseCalendarDay extends Fa.BaseDelEntity {
    id: number;
    calendarCode: string;
    calendarDate: string;
    dayType: CalendarDayType;
    isOpen: boolean;
    holidayName?: string;
    source?: string;
    sourceVersion?: string;
    remark?: string;
  }

  export interface CalendarDayImportItem {
    calendarDate: string;
    dayType: CalendarDayType;
    isOpen: boolean;
    holidayName?: string;
    remark?: string;
  }

  export interface CalendarDayImportRequest {
    calendarCode: string;
    source?: string;
    sourceVersion?: string;
    days: CalendarDayImportItem[];
  }

  export interface CalendarDayImportPreview {
    calendarCode: string;
    total: number;
    added: number;
    changed: number;
    unchanged: number;
    addedDays: BaseCalendarDay[];
    changedDays: BaseCalendarDay[];
  }

  export interface CalendarExternalImportCalendarPreview {
    calendarCode: string;
    source: string;
    sourceVersion: string;
    preview: CalendarDayImportPreview;
  }

  export interface CalendarExternalImportPreview {
    year: number;
    calendars: CalendarExternalImportCalendarPreview[];
    imports: CalendarDayImportRequest[];
  }

  export interface CalendarExternalImportPublishRequest {
    year: number;
    imports: CalendarDayImportRequest[];
  }

  /** BASE-系统-新闻 */
  export interface SysNews extends Fa.BaseDelEntity {
    /** ID */
    id: number;
    /** 标题 */
    title: string;
    /** 内容 */
    content: string;
    /** 封面 */
    cover: string;
    /** 作者 */
    author: string;
    /** 发布时间 */
    pubTime: string;
  }
}

export default Admin;
