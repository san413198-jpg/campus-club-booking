import type { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { Club } from '../entities/Club';
import { Activity } from '../entities/Activity';
import { Booking } from '../entities/Booking';
import { VenueRequest } from '../entities/VenueRequest';
import { ActivityApplication } from '../entities/ActivityApplication';
import { hashPassword } from '../domain/rules';

export async function seedDatabase(ds: DataSource): Promise<void> {
  const userRepo = ds.getRepository(User);
  const clubRepo = ds.getRepository(Club);
  const actRepo = ds.getRepository(Activity);
  const bookingRepo = ds.getRepository(Booking);
  const venueRepo = ds.getRepository(VenueRequest);
  const appRepo = ds.getRepository(ActivityApplication);

  const existingClubs = await clubRepo.count();
  if (existingClubs > 0) {
    // 兼容已存在本地 SQLite 数据库：补齐社团负责人账号、已有活动的物品与资金字段及初始活动申请
    const hasLeader = await userRepo.findOne({ where: { studentId: 'leader01' } });
    if (!hasLeader) {
      await userRepo.save(
        userRepo.create({
          studentId: 'leader01',
          name: '周明远（社长）',
          passwordHash: hashPassword('123456'),
          role: 'club_leader',
          department: '音乐与数字媒体学院',
        }),
      );
    }

    const existingApps = await appRepo.count();
    if (existingApps === 0) {
      const leaderUser = await userRepo.findOne({ where: { studentId: 'leader01' } });
      const studentUser = await userRepo.findOne({ where: { studentId: '20260001' } });
      const clubs = await clubRepo.find({ order: { id: 'ASC' } });
      if (leaderUser && studentUser && clubs.length >= 2) {
        await appRepo.save([
          appRepo.create({
            clubId: clubs[0].id,
            applicantId: leaderUser.id,
            applicantRole: 'club_leader',
            title: '草坪民谣弹唱夜暨新生吉他试音',
            description: '面向全校征集原创或翻唱曲目，现场分组弹唱并开放吉他入门试音体验。',
            category: '文艺体育',
            location: '中心草坪西侧舞台',
            startTime: '2027-01-12 19:00',
            endTime: '2027-01-12 21:00',
            capacity: 60,
            coverImage: '/images/club-music.jpg',
            requiredItems: '参演同学自备木吉他与拨片；社团统一准备户外音箱、无线话筒及暖贴',
            budgetAmount: 360,
            budgetDetail: '户外便携音箱电池 120 元 + 热饮与矿泉水补给 140 元 + 喷绘海报 100 元',
            status: 'pending_admin',
            leaderReviewerId: leaderUser.id,
            leaderReviewNote: '社团负责人直接发起，提交校方终审',
            reviewerId: null,
            reviewNote: '',
            publishedActivityId: null,
          }),
          appRepo.create({
            clubId: clubs[1].id,
            applicantId: studentUser.id,
            applicantRole: 'student',
            title: 'AI 智能体与校园效率工具共创夜',
            description: '2 小时组队完成校园课表提醒、笔记整理小工具原型并进行现场路演。',
            category: '学术科技',
            location: '创新创业工坊 B308',
            startTime: '2027-01-14 18:30',
            endTime: '2027-01-14 20:30',
            capacity: 30,
            coverImage: '/images/club-robotics.jpg',
            requiredItems: '请自备笔记本电脑与充电器；现场提供多口排插及测试数据集',
            budgetAmount: 220,
            budgetDetail: '模型 API 体验券 120 元 + 参会茶歇补给 100 元',
            status: 'pending_leader',
            leaderReviewerId: null,
            leaderReviewNote: '',
            reviewerId: null,
            reviewNote: '',
            publishedActivityId: null,
          }),
        ]);
      }
    } else {
      const legacyPending = await appRepo.find({ where: { status: 'pending' as never } });
      for (const row of legacyPending) {
        row.status = row.applicantRole === 'club_leader' ? 'pending_admin' : 'pending_leader';
        await appRepo.save(row);
      }
    }
    return;
  }

  const admin = await userRepo.save(
    userRepo.create({
      studentId: 'admin01',
      name: '林知夏（团委）',
      passwordHash: hashPassword('admin123'),
      role: 'admin',
      department: '校团委社团联合会',
    }),
  );

  const student = await userRepo.save(
    userRepo.create({
      studentId: '20260001',
      name: '陈宇轩',
      passwordHash: hashPassword('123456'),
      role: 'student',
      department: '计算机科学与技术学院',
    }),
  );

  await userRepo.save(
    userRepo.create({
      studentId: '20260002',
      name: '苏婉清',
      passwordHash: hashPassword('123456'),
      role: 'student',
      department: '建筑与艺术设计学院',
    }),
  );

  const leader = await userRepo.save(
    userRepo.create({
      studentId: 'leader01',
      name: '周明远（社长）',
      passwordHash: hashPassword('123456'),
      role: 'club_leader',
      department: '音乐与数字媒体学院',
    }),
  );

  const clubs = await clubRepo.save([
    clubRepo.create({
      name: '星弦吉他与原创音乐社',
      category: '文艺体育',
      description: '每周举办不插电排练、词曲创作沙龙与草坪音乐节，零基础也能快速上手木吉他与合奏。',
      coverImage: '/images/club-music.jpg',
      presidentName: '周明远',
      location: '大学生活动中心 204',
      memberCount: 64,
      maxCapacity: 80,
      status: 'active',
    }),
    clubRepo.create({
      name: '智行机器人与 AI 创客社',
      category: '学术科技',
      description: '聚焦自主导航小车、视觉识别与开源硬件，常年组队参加全国大学生机器人及智能车竞赛。',
      coverImage: '/images/club-robotics.jpg',
      presidentName: '许嘉诚',
      location: '创新创业工坊 B308',
      memberCount: 52,
      maxCapacity: 60,
      status: 'active',
    }),
    clubRepo.create({
      name: '光影纪事摄影与视觉社',
      category: '文艺体育',
      description: '涵盖胶片冲洗、人像布光与建筑摄影外拍，每学期在图书馆中庭举办校园主题影展。',
      coverImage: '/images/club-art.jpg',
      presidentName: '沈亦安',
      location: '艺术楼展览厅 102',
      memberCount: 47,
      maxCapacity: 65,
      status: 'active',
    }),
    clubRepo.create({
      name: '青羽户外与骑行协会',
      category: '文艺体育',
      description: '晨间羽毛球畅打、环湖低碳骑行与近郊轻徒步，用汗水和脚步探索城市与自然。',
      coverImage: '/images/club-sports.jpg',
      presidentName: '赵子豪',
      location: '东区风雨操场看台下',
      memberCount: 88,
      maxCapacity: 100,
      status: 'active',
    }),
    clubRepo.create({
      name: '知行读书与思辨社',
      category: '学术科技',
      description: '围绕哲学、社会学与经典文学展开圆桌共读和模拟辩论，用深度对话拓展思维边界。',
      coverImage: '/images/club-reading.jpg',
      presidentName: '温书禾',
      location: '图书馆四楼研讨室 A',
      memberCount: 39,
      maxCapacity: 50,
      status: 'active',
    }),
    clubRepo.create({
      name: '暖阳校园志愿服务团',
      category: '志愿公益',
      description: '定期组织社区支教、图书馆整理、校园导览与环保净山活动，累计志愿时长可认证。',
      coverImage: '/images/hero-campus.jpg',
      presidentName: '顾宁溪',
      location: '学生活动中心 109',
      memberCount: 95,
      maxCapacity: 120,
      status: 'active',
    }),
  ]);

  const [music, robotics, photo, sports, reading, volunteer] = clubs;

  const activities = await actRepo.save([
    actRepo.create({
      clubId: music.id,
      title: '冬日暖光不插电音乐开放麦',
      description: '木吉他、键盘与人声即兴合唱，欢迎自带乐器或单纯来听歌放松，现场提供热可可。',
      category: '文艺体育',
      location: '大学生活动中心 204 排练厅',
      startTime: '2026-12-30 19:00',
      endTime: '2026-12-30 21:00',
      capacity: 40,
      bookedCount: 28,
      coverImage: '/images/club-music.jpg',
      requiredItems: '可自备木吉他/卡洪鼓或歌词本；社团提供 4 把备用吉他、话筒及一次性纸杯',
      budgetAmount: 320,
      budgetDetail: '热可可及小食补给 180 元 + 备用琴弦与电池 90 元 + 签到台物料 50 元',
      organizerName: '周明远',
      status: 'published',
    }),
    actRepo.create({
      clubId: robotics.id,
      title: 'ROS2 视觉避障小车实战工作坊',
      description: '手把手搭建摄像头循迹与激光雷达避障节点，提供全套开发板实验箱，零基础可跟练。',
      category: '学术科技',
      location: '创新创业工坊 B308',
      startTime: '2026-12-31 14:00',
      endTime: '2026-12-31 17:00',
      capacity: 24,
      bookedCount: 21,
      coverImage: '/images/club-robotics.jpg',
      requiredItems: '自备笔记本电脑（建议预装 Ubuntu 或 WSL2）；实验室提供树莓派小车套件与网线',
      budgetAmount: 480,
      budgetDetail: '传感器耗材与杜邦线采购 300 元 + 赛道地贴物料 180 元',
      organizerName: '许嘉诚',
      status: 'published',
    }),
    actRepo.create({
      clubId: photo.id,
      title: '校园光影策展与胶片相机体验日',
      description: '现场展出 40 幅年度精选校园作品，并开放 10 台经典胶片机供预约同学现场试拍交流。',
      category: '文艺体育',
      location: '艺术楼展览厅 102',
      startTime: '2027-01-02 10:00',
      endTime: '2027-01-02 12:30',
      capacity: 30,
      bookedCount: 16,
      coverImage: '/images/club-art.jpg',
      requiredItems: '着装舒适即可，有个人相机可自带 SD 卡；社团免费提供试拍胶卷与导览手册',
      budgetAmount: 560,
      budgetDetail: '40 幅展品相框冲印 360 元 + 试拍体验胶卷 2 卷 200 元',
      organizerName: '沈亦安',
      status: 'published',
    }),
    actRepo.create({
      clubId: sports.id,
      title: '元旦晨曦环湖骑行与羽毛球热身局',
      description: '从东区操场出发，沿绿道骑行 12 公里后返回场馆自由分组双打，提供应急补给包。',
      category: '文艺体育',
      location: '东区风雨操场南门',
      startTime: '2027-01-03 08:30',
      endTime: '2027-01-03 11:30',
      capacity: 35,
      bookedCount: 22,
      coverImage: '/images/club-sports.jpg',
      requiredItems: '自备运动鞋、骑行头盔（无头盔可登记领备用）及水壶；社团提供羽毛球拍、球与急救包',
      budgetAmount: 420,
      budgetDetail: '比赛级羽毛球 4 桶 240 元 + 电解质饮品与能量棒 180 元',
      organizerName: '赵子豪',
      status: 'published',
    }),
    actRepo.create({
      clubId: reading.id,
      title: '第 18 期圆桌共读：《设计中的设计》',
      description: '一起探讨日常物品背后的克制美学与人本视角，每人准备一段印象最深的摘录参与讨论。',
      category: '学术科技',
      location: '图书馆四楼研讨室 A',
      startTime: '2027-01-04 18:30',
      endTime: '2027-01-04 20:30',
      capacity: 18,
      bookedCount: 12,
      coverImage: '/images/club-reading.jpg',
      requiredItems: '提前阅读第 1–3 章并准备 1 段摘录卡片；自带水杯（研讨室提供热茶）',
      budgetAmount: 150,
      budgetDetail: '共读参考书目 3 册 110 元 + 书签与便签物料 40 元',
      organizerName: '温书禾',
      status: 'published',
    }),
    actRepo.create({
      clubId: volunteer.id,
      title: '寒假迎新校园导览志愿者招募宣讲',
      description: '面向全校招募校园文化讲解员，完成培训与服务后可累计 8 小时公益志愿时长认证。',
      category: '志愿公益',
      location: '学生活动中心 109',
      startTime: '2027-01-05 15:00',
      endTime: '2027-01-05 16:30',
      capacity: 50,
      bookedCount: 31,
      coverImage: '/images/hero-campus.jpg',
      requiredItems: '携带学生证或校园卡用于志愿系统登记，自备签字笔',
      budgetAmount: 200,
      budgetDetail: '志愿者徽章与工作证制作 140 元 + 培训资料印刷 60 元',
      organizerName: '顾宁溪',
      status: 'published',
    }),
  ]);

  await bookingRepo.save(
    bookingRepo.create({
      activityId: activities[0].id,
      userId: student.id,
      clubId: music.id,
      status: 'confirmed',
      note: '期待现场听木吉他合奏！',
    }),
  );

  await venueRepo.save([
    venueRepo.create({
      clubId: music.id,
      applicantId: student.id,
      venueName: '大学生活动中心 302',
      purpose: '新春音乐会首次全员联排',
      bookingDate: '2027-01-08',
      startTime: '14:00',
      endTime: '16:00',
      expectedCount: 45,
      status: 'approved',
      reviewerId: admin.id,
      reviewNote: '已核对无撞期，准予借用。',
    }),
    venueRepo.create({
      clubId: reading.id,
      applicantId: student.id,
      venueName: '图书馆四楼研讨室 A',
      purpose: '跨学院辩论赛赛前模拟',
      bookingDate: '2027-01-10',
      startTime: '18:30',
      endTime: '20:30',
      expectedCount: 16,
      status: 'pending',
      reviewerId: null,
      reviewNote: '',
    }),
  ]);

  await appRepo.save([
    appRepo.create({
      clubId: music.id,
      applicantId: leader.id,
      applicantRole: 'club_leader',
      title: '草坪民谣弹唱夜暨新生吉他试音',
      description: '面向全校征集原创或翻唱曲目，现场分组弹唱并开放吉他入门试音体验。',
      category: '文艺体育',
      location: '中心草坪西侧舞台',
      startTime: '2027-01-12 19:00',
      endTime: '2027-01-12 21:00',
      capacity: 60,
      coverImage: '/images/club-music.jpg',
      requiredItems: '参演同学自备木吉他与拨片；社团统一准备户外音箱、无线话筒及暖贴',
      budgetAmount: 360,
      budgetDetail: '户外便携音箱电池 120 元 + 热饮与矿泉水补给 140 元 + 喷绘海报 100 元',
      status: 'pending_admin',
      leaderReviewerId: leader.id,
      leaderReviewNote: '社团负责人发起，待学校管理员审批',
      reviewerId: null,
      reviewNote: '',
      publishedActivityId: null,
    }),
    appRepo.create({
      clubId: robotics.id,
      applicantId: student.id,
      applicantRole: 'student',
      title: 'AI 智能体与校园效率工具共创夜',
      description: '2 小时组队完成校园课表提醒、笔记整理小工具原型并进行现场路演。',
      category: '学术科技',
      location: '创新创业工坊 B308',
      startTime: '2027-01-14 18:30',
      endTime: '2027-01-14 20:30',
      capacity: 30,
      coverImage: '/images/club-robotics.jpg',
      requiredItems: '请自备笔记本电脑与充电器；现场提供多口排插及测试数据集',
      budgetAmount: 220,
      budgetDetail: '模型 API 体验券 120 元 + 参会茶歇补给 100 元',
      status: 'pending_leader',
      leaderReviewerId: null,
      leaderReviewNote: '',
      reviewerId: null,
      reviewNote: '',
      publishedActivityId: null,
    }),
  ]);
}
