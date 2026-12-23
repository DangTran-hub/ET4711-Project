import type { queuedTasks } from '@/features/sync-queue';

type Task = ReturnType<typeof queuedTasks>[number];

export function uploadMessage(code: string | null, submitted: boolean) {
  const saved = submitted
    ? 'Báo cáo đã lưu trên máy, điều phối viên chưa nhận được.'
    : 'Ảnh đã lưu trên máy. Bạn có thể tiếp tục chụp.';
  if (code === 'storage/quota-exceeded') {
    return saved + ' Firebase Storage bị giới hạn. Nhờ quản trị viên kiểm tra thanh toán và hạn mức rồi thử lại.';
  }
  if (code === 'storage/unauthorized') {
    return saved + ' Không có quyền tải ảnh lên. Nhờ quản trị viên kiểm tra quyền rồi thử lại.';
  }
  return saved + ' Không tải được ảnh lên. Kiểm tra kết nối rồi thử lại.';
}

const labels = {
  CHECK_IN: 'Xác nhận có mặt',
  UPLOAD_PHOTO: 'Ảnh nghiệm thu',
  UPLOAD_SIGNATURE: 'Chữ ký',
  SUBMIT_REPORT: 'Báo cáo nghiệm thu',
};

export function groupQueue(tasks: Task[]) {
  const groups = new Map<string, { ticketId: string; first: Task; counts: Map<string, number>; blocked: number }>();
  for (const task of tasks) {
    const { ticketId } = task;
    let group = groups.get(ticketId);
    if (!group) {
      group = { ticketId, first: task, counts: new Map(), blocked: 0 };
      groups.set(ticketId, group);
    }
    const label = labels[task.type];
    group.counts.set(label, (group.counts.get(label) ?? 0) + 1);
    if (task.status === 'BLOCKED') group.blocked++;
  }
  return Array.from(groups.values());
}

export function sendingLabel(type: Task['type']) {
  if (type === 'UPLOAD_PHOTO') return 'Đang tải ảnh lên';
  if (type === 'SUBMIT_REPORT') return 'Đang gửi báo cáo';
  return 'Đang gửi xác nhận có mặt';
}

export function queueStatus(task: Task, online: boolean, submitted = false) {
  const checkIn = task.type === 'CHECK_IN';
  const network = checkIn && task.lastErrorCode === 'NETWORK';
  if (task.status === 'FAILED_PERMANENT' || task.status === 'BLOCKED') {
    if (task.type === 'SUBMIT_REPORT' && task.status === 'FAILED_PERMANENT' &&
      ['INVALID_BODY', 'PHOTO_HASH_MISMATCH'].includes(task.lastErrorCode ?? '')) {
      return { title: 'Báo cáo chưa được tiếp nhận', message: 'Gửi lại ảnh gốc và báo cáo đã lưu trên máy.',
        retryUpload: online, failed: true };
    }
    if (task.type === 'UPLOAD_PHOTO' && task.status === 'FAILED_PERMANENT') {
      return { title: 'Chưa tải được ảnh', message: uploadMessage(task.lastErrorCode, submitted),
        retryUpload: online, failed: true };
    }
    let message = 'Không gửi được dữ liệu. Hãy liên hệ điều phối viên.';
    if (network) message = 'Không gửi được xác nhận. Kiểm tra kết nối rồi gửi lại.';
    else if (checkIn && ['OUT_OF_GEOFENCE', 'GPS_ACCURACY_TOO_LOW'].includes(task.lastErrorCode ?? '')) {
      const reason = task.lastErrorCode === 'OUT_OF_GEOFENCE'
        ? 'Bạn ở ngoài phạm vi cho phép.' : 'Vị trí GPS chưa đủ chính xác.';
      message = reason + ' Khi có mạng, hãy mở công việc tại hiện trường, xác nhận lại vị trí và chụp lại ảnh.';
    } else if (task.lastErrorCode === 'NOT_ASSIGNED_TO_YOU') {
      message = 'Công việc chưa được giao cho bạn. Hãy liên hệ điều phối viên.';
    } else if (task.lastErrorCode === 'INVALID_STATE_TRANSITION') {
      message = 'Trạng thái công việc đã thay đổi. Hãy liên hệ điều phối viên.';
    }
    return { title: 'Cần xử lý', message, retry: network && online, failed: true };
  }
  if (!online) return { title: 'Chờ kết nối', message: 'Dữ liệu đã lưu trên thiết bị.' };
  if (task.status === 'SYNCING') return { title: sendingLabel(task.type),
    message: task.type === 'SUBMIT_REPORT' ? 'Đang chờ máy chủ kiểm tra và tiếp nhận báo cáo.'
      : 'Dữ liệu đã lưu trên thiết bị. Bạn có thể tiếp tục làm việc.' };
  if (task.status === 'FAILED_RETRYABLE') {
    return { title: 'Chờ gửi lại', message: 'Ứng dụng sẽ tự thử lại.', retry: network };
  }
  return { title: 'Chờ đồng bộ', message: 'Ứng dụng sẽ tự gửi theo thứ tự.' };
}
