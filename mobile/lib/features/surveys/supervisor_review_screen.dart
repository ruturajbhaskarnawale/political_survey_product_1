import 'package:flutter/material.dart';

class ReviewQueueItem {
  final String classificationId;
  final String surveyId;
  final String relevance;
  final String sentiment;
  final String topic;
  final String evidenceText;
  final int startMs;
  final int endMs;
  final double confidence;
  final String reviewStatus;
  final String surveyorId;
  final String? fraudLevel;
  final List<String>? fraudReasons;

  const ReviewQueueItem({
    required this.classificationId,
    required this.surveyId,
    required this.relevance,
    required this.sentiment,
    required this.topic,
    required this.evidenceText,
    required this.startMs,
    required this.endMs,
    required this.confidence,
    required this.reviewStatus,
    required this.surveyorId,
    this.fraudLevel,
    this.fraudReasons,
  });
}

class SupervisorReviewScreen extends StatefulWidget {
  final List<ReviewQueueItem> items;
  final Future<void> Function(String classificationId, String field, String newValue, String reason)? onCorrect;

  const SupervisorReviewScreen({
    super.key,
    required this.items,
    this.onCorrect,
  });

  @override
  State<SupervisorReviewScreen> createState() => _SupervisorReviewScreenState();
}

class _SupervisorReviewScreenState extends State<SupervisorReviewScreen> {
  late List<ReviewQueueItem> _queue;

  @override
  void initState() {
    super.initState();
    _queue = List.from(widget.items);
  }

  void _showCorrectionDialog(ReviewQueueItem item) {
    final topicController = TextEditingController(text: item.topic);
    final reasonController = TextEditingController();

    showDialog(
      context: context,
      builder: (dialogCtx) {
        return AlertDialog(
          title: const Text('Supervisor Correction (F7)'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Original Statement: "${item.evidenceText}"', style: const TextStyle(fontStyle: FontStyle.italic)),
              const SizedBox(height: 12),
              TextField(
                controller: topicController,
                decoration: const InputDecoration(labelText: 'Corrected Civic Topic'),
              ),
              const SizedBox(height: 8),
              TextField(
                controller: reasonController,
                decoration: const InputDecoration(labelText: 'Audit Reason for Correction'),
              ),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogCtx),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: () async {
                final newTopic = topicController.text.trim();
                final reason = reasonController.text.trim();
                if (newTopic.isNotEmpty && reason.isNotEmpty) {
                  if (widget.onCorrect != null) {
                    await widget.onCorrect!(item.classificationId, 'topic', newTopic, reason);
                  }
                  if (mounted) {
                    setState(() {
                      _queue.removeWhere((q) => q.classificationId == item.classificationId);
                    });
                  }
                  if (dialogCtx.mounted) {
                    Navigator.pop(dialogCtx);
                  }
                }
              },
              child: const Text('Save Correction & Audit Log'),
            ),
          ],
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Supervisor Review Queue (${_queue.length})'),
        backgroundColor: Colors.indigo.shade50,
      ),
      body: _queue.isEmpty
          ? const Center(child: Text('Review queue empty. All items verified!'))
          : ListView.builder(
              itemCount: _queue.length,
              itemBuilder: (context, index) {
                final item = _queue[index];
                final isLowConfidence = item.confidence < 0.70;

                return Card(
                  margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: isLowConfidence ? Colors.amber : Colors.blueGrey,
                      child: Text('${(item.confidence * 100).toInt()}%', style: const TextStyle(fontSize: 10, color: Colors.white)),
                    ),
                    title: Text(item.evidenceText, style: const TextStyle(fontWeight: FontWeight.bold)),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('Topic: ${item.topic} • Relevance: ${item.relevance.toUpperCase()}'),
                        Text('Surveyor: ${item.surveyorId} • Offset: ${(item.startMs / 1000).toStringAsFixed(1)}s', style: const TextStyle(fontSize: 11)),
                        if (item.fraudLevel != null) ...[
                          const SizedBox(height: 4),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: item.fraudLevel == 'high'
                                  ? Colors.red.shade100
                                  : item.fraudLevel == 'medium'
                                      ? Colors.amber.shade100
                                      : Colors.grey.shade200,
                              borderRadius: BorderRadius.circular(4),
                              border: Border.all(
                                color: item.fraudLevel == 'high'
                                    ? Colors.red
                                    : item.fraudLevel == 'medium'
                                        ? Colors.orange
                                        : Colors.grey,
                              ),
                            ),
                            child: Text(
                              'FRAUD RISK: ${item.fraudLevel!.toUpperCase()}',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.bold,
                                color: item.fraudLevel == 'high'
                                    ? Colors.red.shade900
                                    : item.fraudLevel == 'medium'
                                        ? Colors.brown.shade900
                                        : Colors.black87,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                    trailing: ElevatedButton.icon(
                      icon: const Icon(Icons.edit, size: 16),
                      label: const Text('Review'),
                      onPressed: () => _showCorrectionDialog(item),
                    ),
                  ),
                );
              },
            ),
    );
  }
}
