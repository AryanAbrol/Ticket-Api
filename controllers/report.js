const Ticket = require('../models/ticketmodel');

/**
 * Helper function to convert milliseconds into a human-readable format (Days, Hours, Minutes).
 * The duration in milliseconds.
 * A formatted string like "1 day, 4 hours, 30 minutes".
 */
const formatMillisecondsToDHMS = (millis) => {
  if (millis === 0 || !millis) {
    return 'N/A'; // Or '0 minutes' if you prefer
  }

  // 1 second = 1000 milliseconds
  // 1 minute = 60 seconds
  // 1 hour = 60 minutes
  // 1 day = 24 hours

  let seconds = Math.floor(millis / 1000);
  
  const days = Math.floor(seconds / 86400); // 86400 seconds in a day
  seconds %= 86400;

  const hours = Math.floor(seconds / 3600); // 3600 seconds in an hour
  seconds %= 3600;

  const minutes = Math.floor(seconds / 60);

  const parts = [];
  if (days > 0) {
    parts.push(`${days} day${days > 1 ? 's' : ''}`);
  }
  if (hours > 0) {
    parts.push(`${hours} hour${hours > 1 ? 's' : ''}`);
  }
  if (minutes > 0) {
    parts.push(`${minutes} minute${minutes > 1 ? 's' : ''}`);
  }

  // If the duration is less than a minute but not zero
  if (parts.length === 0 && millis > 0) {
      return 'Less than a minute';
  }

  return parts.join(', ');
};


// Get---> /api/reports?period=daily,weekly,monthly,all
exports.getReports = async (req, res, next) => {
  try {
    // default filter set as weekly
    const { period = 'weekly' } = req.query;
    let startDate = new Date();
    let matchStage = {};

    if (period === 'daily') {
      startDate.setDate(startDate.getDate() - 1);
      matchStage = { createdAt: { $gte: startDate } };
    } else if (period === 'weekly') {
      startDate.setDate(startDate.getDate() - 7);
      matchStage = { createdAt: { $gte: startDate } };
    } else if (period === 'monthly') {
      startDate.setMonth(startDate.getMonth() - 1);
      matchStage = { createdAt: { $gte: startDate } };
    }

    const stats = await Ticket.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          totalTickets: { $sum: 1 },
          resolvedTickets: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          closedTickets: { $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] } },
          pendingTickets: { $sum: { $cond: [{ $in: ['$status', ['Open', 'In Progress']] }, 1, 0] } },
          // MODIFICATION 1: Calculate average in milliseconds for better precision
          avgResolutionTimeInMillis: {
            $avg: {
              $cond: [
                { $eq: ['$status', 'Resolved'] },
                { $subtract: ['$updatedAt', '$createdAt'] }, // This gives milliseconds
                null
              ]
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          totalTickets: 1,
          resolvedTickets: 1,
          closedTickets: 1,
          pendingTickets: 1,
          // MODIFICATION 2: Pass the milliseconds value through
          averageResolutionTimeInMillis: { $ifNull: ['$avgResolutionTimeInMillis', 0] }
        }
      }
    ]);
    
    // Default data if no tickets are found in the period
    const rawReportData = stats.length > 0 ? stats[0] : {
        totalTickets: 0,
        resolvedTickets: 0,
        closedTickets: 0,
        pendingTickets: 0,
        averageResolutionTimeInMillis: 0
    };

    // MODIFICATION 3: Format the data for the final response
    const finalReportData = {
        totalTickets: rawReportData.totalTickets,
        resolvedTickets: rawReportData.resolvedTickets,
        closedTickets: rawReportData.closedTickets,
        pendingTickets: rawReportData.pendingTickets,
        averageResolutionTime: {
            inHours: rawReportData.averageResolutionTimeInMillis / 3600000, // Keep the decimal value
            formatted: formatMillisecondsToDHMS(rawReportData.averageResolutionTimeInMillis) // Add the human-readable string
        }
    };

    res.status(200).json({
      success: true,
      reportPeriod: period,
      data: finalReportData
    });
  } catch (error) {
    next(error);
  }
};