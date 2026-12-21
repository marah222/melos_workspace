import 'package:core/core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import 'package:feature_catalog/src/presentation/bloc/catalog_bloc.dart';
import 'package:feature_catalog/src/presentation/bloc/catalog_event.dart';
import 'package:feature_catalog/src/presentation/bloc/catalog_state.dart';
import 'package:feature_catalog/src/presentation/widgets/product_card.dart';

/// Main catalog screen binding search, infinite scroll, and offline indicators.
class CatalogPage extends StatefulWidget {
  /// Creates a [CatalogPage].
  const CatalogPage({
    required this.onSignOut,
    super.key,
  });

  /// Callback supplied by app shell to trigger AuthBloc sign-out.
  final VoidCallback onSignOut;

  @override
  State<CatalogPage> createState() => _CatalogPageState();
}

class _CatalogPageState extends State<CatalogPage> {
  final _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final max = _scrollController.position.maxScrollExtent;
    final current = _scrollController.position.pixels;
    if (current >= max - 240) {
      context.read<CatalogBloc>().add(const CatalogLoadMoreRequested());
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Shelf'),
        actions: [
          IconButton(
            key: const Key('sign_out_button'),
            tooltip: 'Sign out',
            onPressed: widget.onSignOut,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: BlocConsumer<CatalogBloc, CatalogState>(
        listenWhen: (prev, curr) =>
            curr.failure != null &&
            curr.failure != prev.failure &&
            curr.status == CatalogStatus.success,
        listener: (context, state) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(state.failure!.message)),
          );
        },
        builder: (context, state) {
          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
                child: TextField(
                  key: const Key('catalog_search_field'),
                  onChanged: (q) =>
                      context.read<CatalogBloc>().add(CatalogQueryChanged(q)),
                  decoration: const InputDecoration(
                    prefixIcon: Icon(Icons.search),
                    hintText: 'Search products',
                    border: OutlineInputBorder(),
                  ),
                ),
              ),
              if (state.isOffline)
                const OfflineBanner(
                  message: 'Offline mode — showing last cached first page.',
                ),
              Expanded(
                child: switch (state.status) {
                  CatalogStatus.initial || CatalogStatus.loading =>
                    const Center(child: CircularProgressIndicator()),
                  CatalogStatus.empty => const Center(
                      child: Text('No products found.'),
                    ),
                  CatalogStatus.failure => Center(
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(state.failure?.message ?? 'Something went wrong.'),
                          const SizedBox(height: 12),
                          FilledButton(
                            onPressed: () => context
                                .read<CatalogBloc>()
                                .add(const CatalogRetryRequested()),
                            child: const Text('Retry'),
                          ),
                        ],
                      ),
                    ),
                  CatalogStatus.success => RefreshIndicator(
                      onRefresh: () async => context
                          .read<CatalogBloc>()
                          .add(const CatalogRefreshed()),
                      child: ListView.builder(
                        controller: _scrollController,
                        itemCount: state.items.length,
                        itemBuilder: (_, index) =>
                            ProductCard(product: state.items[index]),
                      ),
                    ),
                },
              ),
            ],
          );
        },
      ),
    );
  }
}
