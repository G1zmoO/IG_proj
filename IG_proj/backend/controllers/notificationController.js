const Notification = require('../models/notificationModel');

// ---------- Вспомогательные функции для других контроллеров ----------

// Создаёт уведомление. Вызывается из лайков, комментариев и подписок.
// Ошибка уведомления не должна ломать основное действие (лайк уже поставлен),
// поэтому ошибки здесь только логируются
const createNotification = async ({ recipient, sender, type, post, comment }) => {
  try {
    // О своих действиях со своим контентом уведомлять не нужно
    if (recipient.toString() === sender.toString()) return;

    await Notification.create({ recipient, sender, type, post, comment });
  } catch (error) {
    console.error('Create notification error:', error);
  }
};

// Удаляет уведомления по условию: сняли лайк, отписались, удалили комментарий или пост
const removeNotifications = async (filter) => {
  try {
    await Notification.deleteMany(filter);
  } catch (error) {
    console.error('Remove notifications error:', error);
  }
};

// ---------- Обработчики маршрутов ----------

// GET /api/notifications — мои уведомления, новые сверху
const getNotifications = async (req, res, next) => {
  try {
    const [notifications, unreadCount] = await Promise.all([
      Notification.find({ recipient: req.user._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate('sender', 'username avatar')
        .populate('post', 'image'), // миниатюра поста справа, как в макете
      Notification.countDocuments({ recipient: req.user._id, read: false }),
    ]);

    res.json({ notifications, unreadCount });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/read-all — отметить все как прочитанные
const markAllAsRead = async (req, res, next) => {
  try {
    const { modifiedCount } = await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { read: true }
    );
    res.json({ message: 'All notifications marked as read', updated: modifiedCount });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/:id/read — отметить одно как прочитанное
const markAsRead = async (req, res, next) => {
  try {
    // recipient в условии: нельзя отметить чужое уведомление
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { read: true },
      { returnDocument: 'after' }
    );

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json(notification);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createNotification,
  removeNotifications,
  getNotifications,
  markAllAsRead,
  markAsRead,
};
