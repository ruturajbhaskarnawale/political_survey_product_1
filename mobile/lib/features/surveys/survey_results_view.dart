import 'package:flutter/material.dart';

class ResultSegment {
  final String classificationId;
  final String relevance; // 'relevant', 'off_topic', 'uncertain'
  final String sentiment; // 'positive', 'neutral', 'negative'
  final String topic;
  final String evidenceText;
  final int startMs;
  final int endMs;
  final double confidence;

  const ResultSegment({
    required this.classificationId,
    required this.relevance,
    required this.sentiment,
    required this.topic,
    required this.evidenceText,
    required this.startMs,
    required this.endMs,
    required this.confidence,
  });
}

class SurveyResultsViewScreen extends StatefulWidget {
  final String surveyId;
  final List<ResultSegment> segments;

  const SurveyResultsViewScreen({
    super.key,
    required this.surveyId,
    required this.segments,
  });

  @override
  State<SurveyResultsViewScreen> createState() => _SurveyResultsViewScreenState();
}

class _SurveyResultsViewScreenState extends State<SurveyResultsViewScreen> {
  String? _currentlyPlayingId;

  void _playClip(ResultSegment segment) {
    setState(() {
      _currentlyPlayingId = segment.classificationId;
    });

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          'Playing clip [${(segment.startMs / 1000).toStringAsFixed(1)}s - ${(segment.endMs / 1000).toStringAsFixed(1)}s]: "${segment.evidenceText}"',
        ),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text('Survey Evidence: ${widget.surveyId.substring(0, 8)}...'),
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              color: Colors.grey.shade50,
              child: const Padding(
                padding: EdgeInsets.all(12.0),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceAround,
                  children: [
                    Row(children: [
                      CircleAvatar(radius: 6, backgroundColor: Colors.green),
                      SizedBox(width: 4),
                      Text('Relevant Issue', style: TextStyle(fontSize: 12))
                    ]),
                    Row(children: [
                      CircleAvatar(radius: 6, backgroundColor: Colors.red),
                      SizedBox(width: 4),
                      Text('Off-Topic', style: TextStyle(fontSize: 12))
                    ]),
                    Row(children: [
                      CircleAvatar(radius: 6, backgroundColor: Colors.amber),
                      SizedBox(width: 4),
                      Text('Uncertain', style: TextStyle(fontSize: 12))
                    ]),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 12),
            Expanded(
              child: ListView.builder(
                itemCount: widget.segments.length,
                itemBuilder: (context, index) {
                  final seg = widget.segments[index];
                  final isPlaying = _currentlyPlayingId == seg.classificationId;

                  return Card(
                    margin: const EdgeInsets.symmetric(vertical: 6.0),
                    shape: RoundedRectangleBorder(
                      side: BorderSide(
                        color: _getRelevanceColor(seg.relevance),
                        width: 1.5,
                      ),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: ListTile(
                      leading: IconButton(
                        icon: Icon(
                          isPlaying ? Icons.pause_circle_filled : Icons.play_circle_fill,
                          color: _getRelevanceColor(seg.relevance),
                          size: 32,
                        ),
                        onPressed: () => _playClip(seg),
                      ),
                      title: Text(
                        seg.evidenceText,
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const SizedBox(height: 4),
                          Text(
                            'Topic: ${seg.topic} • Sentiment: ${seg.sentiment}',
                            style: const TextStyle(fontSize: 12),
                          ),
                          Text(
                            'Timestamp: ${(seg.startMs / 1000).toStringAsFixed(1)}s - ${(seg.endMs / 1000).toStringAsFixed(1)}s (Conf: ${(seg.confidence * 100).toInt()}%)',
                            style: TextStyle(fontSize: 11, color: Colors.grey.shade700),
                          ),
                        ],
                      ),
                      trailing: Chip(
                        label: Text(
                          seg.relevance.toUpperCase(),
                          style: const TextStyle(fontSize: 10, color: Colors.white),
                        ),
                        backgroundColor: _getRelevanceColor(seg.relevance),
                        padding: EdgeInsets.zero,
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }

  Color _getRelevanceColor(String relevance) {
    switch (relevance.toLowerCase()) {
      case 'relevant':
        return Colors.green.shade700;
      case 'off_topic':
        return Colors.red.shade700;
      case 'uncertain':
      default:
        return Colors.amber.shade800;
    }
  }
}
